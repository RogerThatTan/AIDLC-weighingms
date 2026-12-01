import type {
  ScaleInfo,
  ScaleSelectionInput,
  ScaleSelectionResult,
  ScaleStatusCode,
  SimulatorCommand,
  WeightReading,
} from './types.js';

/**
 * Boundary for Dummy Scale device access.
 * Selection uses caller-supplied target+unit only — never OrgaTEX/recipe.
 */
export interface ScaleAdapter {
  listScales(): Promise<ScaleInfo[]>;
  getStatus(scaleId: string): Promise<ScaleInfo>;
  getWeight(scaleId: string): Promise<WeightReading>;
  tare(scaleId: string): Promise<{ ok: true; scaleId: string; net: number; unit: string }>;
  selectScale(input: ScaleSelectionInput): Promise<ScaleSelectionResult>;
  runSimulator(scaleId: string, command: SimulatorCommand): Promise<{
    ok: true;
    scaleId: string;
    mode: string;
  }>;
  /** Training-only: set READY / FAULT / UNAVAILABLE so FR-20 can be demonstrated. */
  setTrainingStatus(
    scaleId: string,
    status: ScaleStatusCode,
  ): Promise<ScaleInfo>;
  getPrecisionMaxKg(): Promise<number>;
}
