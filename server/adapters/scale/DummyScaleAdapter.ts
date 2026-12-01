import { promises as fs } from 'node:fs';
import { selectScale as selectScaleRule, toKilograms } from '../../services/selectScale.js';
import { config } from '../../config.js';
import type { ScaleAdapter } from './ScaleAdapter.js';
import type {
  MassUnit,
  ScaleConfigFile,
  ScaleInfo,
  ScaleSelectionInput,
  ScaleSelectionResult,
  ScaleStatusCode,
  SimulatorCommand,
  SimulatorMode,
  SimulatorRangeContext,
  WeightReading,
} from './types.js';
import {
  ScaleNotFoundError,
  ScaleUnavailableError,
  ScaleValidationError,
} from './types.js';

interface ScaleRuntime {
  info: ScaleInfo;
  /** Net weight in the scale's display unit. */
  net: number;
  mode: SimulatorMode;
  range?: SimulatorRangeContext;
  riseStep: number;
}

export class DummyScaleAdapter implements ScaleAdapter {
  private loaded: ScaleConfigFile | null = null;
  private runtime = new Map<string, ScaleRuntime>();

  constructor(
    private readonly options: {
      configPath?: string;
      forceUnavailable?: boolean;
      precisionMaxKgOverride?: number;
    } = {},
  ) {}

  private get forceUnavailable(): boolean {
    return this.options.forceUnavailable ?? config.forceScaleUnavailable;
  }

  private async loadConfig(): Promise<ScaleConfigFile> {
    if (this.loaded) return this.loaded;
    const configPath = this.options.configPath ?? config.scaleConfigPath;
    const raw = await fs.readFile(configPath, 'utf8');
    const parsed = JSON.parse(raw) as ScaleConfigFile;
    if (!Array.isArray(parsed.scales) || parsed.scales.length === 0) {
      throw new ScaleValidationError('scale-config.json must define scales[]');
    }
    this.loaded = parsed;
    for (const info of parsed.scales) {
      if (!this.runtime.has(info.id)) {
        this.runtime.set(info.id, {
          info: { ...info },
          net: 0,
          mode: 'idle',
          riseStep: 0,
        });
      }
    }
    return this.loaded;
  }

  private assertAvailable(): void {
    if (this.forceUnavailable) {
      throw new ScaleUnavailableError('Dummy Scale is unavailable (training flag)');
    }
  }

  private async getRuntime(scaleId: string, opts?: { allowOffline?: boolean }): Promise<ScaleRuntime> {
    await this.loadConfig();
    const rt = this.runtime.get(scaleId);
    if (!rt) {
      throw new ScaleNotFoundError(`Scale not found: ${scaleId}`);
    }
    if (
      !opts?.allowOffline &&
      (rt.info.status === 'UNAVAILABLE' || rt.info.status === 'FAULT')
    ) {
      throw new ScaleUnavailableError(`Scale ${scaleId} status is ${rt.info.status}`);
    }
    return rt;
  }

  async getPrecisionMaxKg(): Promise<number> {
    if (this.options.precisionMaxKgOverride != null) {
      return this.options.precisionMaxKgOverride;
    }
    const cfg = await this.loadConfig();
    return cfg.precisionMaxKg;
  }

  async listScales(): Promise<ScaleInfo[]> {
    this.assertAvailable();
    const cfg = await this.loadConfig();
    return cfg.scales.map((s) => {
      const rt = this.runtime.get(s.id);
      return rt ? { ...rt.info } : { ...s };
    });
  }

  async getStatus(scaleId: string): Promise<ScaleInfo> {
    this.assertAvailable();
    // Status must remain readable when offline so callers can show FAULT/UNAVAILABLE (FR-20).
    const rt = await this.getRuntime(scaleId, { allowOffline: true });
    return { ...rt.info };
  }

  async setTrainingStatus(scaleId: string, status: ScaleStatusCode): Promise<ScaleInfo> {
    this.assertAvailable();
    if (!['READY', 'FAULT', 'UNAVAILABLE'].includes(status)) {
      throw new ScaleValidationError(`Invalid scale status: ${String(status)}`);
    }
    const rt = await this.getRuntime(scaleId, { allowOffline: true });
    rt.info = { ...rt.info, status };
    return { ...rt.info };
  }

  async selectScale(input: ScaleSelectionInput): Promise<ScaleSelectionResult> {
    this.assertAvailable();
    const cfg = await this.loadConfig();
    const precisionMaxKg = await this.getPrecisionMaxKg();
    return selectScaleRule(input, precisionMaxKg, cfg.scales);
  }

  async tare(scaleId: string): Promise<{ ok: true; scaleId: string; net: number; unit: string }> {
    this.assertAvailable();
    const rt = await this.getRuntime(scaleId);
    rt.net = 0;
    rt.mode = 'idle';
    rt.range = undefined;
    rt.riseStep = 0;
    return { ok: true, scaleId, net: 0, unit: rt.info.displayUnit };
  }

  async runSimulator(
    scaleId: string,
    command: SimulatorCommand,
  ): Promise<{ ok: true; scaleId: string; mode: string }> {
    this.assertAvailable();
    const rt = await this.getRuntime(scaleId);
    const mode = command.mode;
    if (!['idle', 'rise', 'below', 'within', 'over'].includes(mode)) {
      throw new ScaleValidationError(`Unknown simulator mode: ${String(mode)}`);
    }

    if (mode === 'idle') {
      rt.mode = 'idle';
      rt.range = undefined;
      rt.riseStep = 0;
      return { ok: true, scaleId, mode };
    }

    if (!command.range) {
      throw new ScaleValidationError('Simulator modes rise/below/within/over require range {min,target,max,unit}');
    }
    this.assertRange(command.range);
    this.assertRangeFitsScale(rt.info, command.range);

    rt.mode = mode;
    rt.range = command.range;
    rt.riseStep = 0;

    // Snap immediately for discrete modes; rise starts near zero and advances on poll.
    if (mode === 'below') {
      rt.net = this.toDisplay(command.range.min - this.delta(command.range), command.range.unit, rt.info.displayUnit);
    } else if (mode === 'within') {
      rt.net = this.toDisplay(command.range.target, command.range.unit, rt.info.displayUnit);
    } else if (mode === 'over') {
      rt.net = this.toDisplay(command.range.max + this.delta(command.range), command.range.unit, rt.info.displayUnit);
    } else if (mode === 'rise') {
      rt.net = this.toDisplay(0, command.range.unit, rt.info.displayUnit);
    }

    this.clampToCapacity(rt);
    return { ok: true, scaleId, mode };
  }

  async getWeight(scaleId: string): Promise<WeightReading> {
    this.assertAvailable();
    const rt = await this.getRuntime(scaleId);

    if (rt.mode === 'rise' && rt.range) {
      rt.riseStep += 1;
      const progress = Math.min(1, rt.riseStep / 12);
      const value = rt.range.target * progress;
      rt.net = this.toDisplay(value, rt.range.unit, rt.info.displayUnit);
      this.clampToCapacity(rt);
      if (progress >= 1) {
        // Land within range at target when rise completes
        rt.mode = 'within';
      }
    }

    return {
      scaleId,
      net: rt.net,
      unit: rt.info.displayUnit,
      stable: rt.mode !== 'rise',
      timestamp: new Date().toISOString(),
    };
  }

  private assertRange(range: SimulatorRangeContext): void {
    if (range.unit !== 'g' && range.unit !== 'kg') {
      throw new ScaleValidationError('range.unit must be g or kg');
    }
    for (const key of ['min', 'target', 'max'] as const) {
      if (range[key] == null || Number.isNaN(Number(range[key]))) {
        throw new ScaleValidationError(`range.${key} must be numeric`);
      }
    }
    if (!(range.min <= range.target && range.target <= range.max)) {
      throw new ScaleValidationError('range requires min <= target <= max');
    }
  }

  private assertRangeFitsScale(info: ScaleInfo, range: SimulatorRangeContext): void {
    const maxKg = toKilograms(range.max, range.unit);
    // Allow slight overshoot for overweight demo, but keep within ~1.25× capacity
    if (maxKg > info.capacityKg * 1.25) {
      throw new ScaleValidationError(
        `Range max ${range.max}${range.unit} exceeds capacity of ${info.label}`,
      );
    }
  }

  private delta(range: SimulatorRangeContext): number {
    const span = Math.max(range.max - range.min, Math.abs(range.target) * 0.01, 0.001);
    return span * 0.5;
  }

  private toDisplay(value: number, from: MassUnit, display: MassUnit): number {
    const kg = toKilograms(value, from);
    if (display === 'kg') return Number(kg.toFixed(4));
    return Number((kg * 1000).toFixed(3));
  }

  private clampToCapacity(rt: ScaleRuntime): void {
    const capacityDisplay =
      rt.info.displayUnit === 'kg'
        ? rt.info.capacityKg
        : rt.info.capacityKg * 1000;
    // Allow slight overweight for demo, but keep numeric sane
    const hardMax = capacityDisplay * 1.2;
    if (rt.net > hardMax) rt.net = hardMax;
    if (rt.net < 0) rt.net = 0;
  }
}
