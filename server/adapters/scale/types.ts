export type MassUnit = 'g' | 'kg';

export type ScaleClass = 'precision' | 'floor';

export type ScaleStatusCode = 'READY' | 'FAULT' | 'UNAVAILABLE';

export type SimulatorMode = 'idle' | 'rise' | 'below' | 'within' | 'over';

export interface ScaleInfo {
  id: string;
  label: string;
  class: ScaleClass;
  capacityKg: number;
  displayUnit: MassUnit;
  status: ScaleStatusCode;
}

export interface ScaleConfigFile {
  precisionMaxKg: number;
  scales: ScaleInfo[];
}

export interface WeightReading {
  scaleId: string;
  net: number;
  unit: MassUnit;
  stable: boolean;
  timestamp: string;
}

export interface ScaleSelectionInput {
  target: number;
  unit: MassUnit;
}

export interface ScaleSelectionResult {
  scaleId: string;
  label: string;
  class: ScaleClass;
  targetKg: number;
  precisionMaxKg: number;
  rule: string;
}

export interface SimulatorRangeContext {
  min: number;
  target: number;
  max: number;
  unit: MassUnit;
}

export interface SimulatorCommand {
  mode: SimulatorMode;
  range?: SimulatorRangeContext;
}

export class ScaleNotFoundError extends Error {
  readonly code = 'SCALE_NOT_FOUND';

  constructor(message: string) {
    super(message);
    this.name = 'ScaleNotFoundError';
  }
}

export class ScaleUnavailableError extends Error {
  readonly code = 'SCALE_UNAVAILABLE';

  constructor(message: string) {
    super(message);
    this.name = 'ScaleUnavailableError';
  }
}

export class ScaleValidationError extends Error {
  readonly code = 'SCALE_VALIDATION';

  constructor(message: string) {
    super(message);
    this.name = 'ScaleValidationError';
  }
}
