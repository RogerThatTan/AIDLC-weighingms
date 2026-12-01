export type MassUnit = 'g' | 'kg';

export type WeighingResultState = 'underweight' | 'within_range' | 'overweight';

export type ComponentProgressState = 'completed' | 'current' | 'outstanding';

export interface ToleranceBand {
  min: number;
  target: number;
  max: number;
  unit: MassUnit;
}

export interface RecipeLineSeed {
  id: string;
  order: number;
  name: string;
  code: string;
  target: number;
  unit: MassUnit;
  min: number;
  max: number;
  lot: string;
  container: string;
  tare: number;
  scaleHint?: string;
}

export interface SessionComponent {
  id: string;
  order: number;
  name: string;
  code: string;
  band: ToleranceBand;
  lot: string;
  container: string;
  recipeTare: number;
  scaleHint?: string;
  progress: ComponentProgressState;
  weighingRecordId?: string;
}

export interface WeighingRecord {
  id: string;
  sessionId: string;
  batchId: string;
  componentId: string;
  code: string;
  name: string;
  actualWeight: number;
  unit: MassUnit;
  weighingResult: WeighingResultState;
  operator: string;
  lot: string;
  container: string;
  tare: number;
  scaleId: string;
  target: number;
  min: number;
  max: number;
  timestamp: string;
}

export interface BatchContext {
  batchId: string;
  order: string;
  machine: string;
  shade: string;
  fabric?: string;
}

export type WriteBackStatus = 'not_started' | 'pending' | 'succeeded' | 'failed';
export type PrintStatus = 'not_started' | 'pending' | 'succeeded' | 'failed';

export interface SummaryLine {
  componentId: string;
  code: string;
  name: string;
  target: number;
  min: number;
  max: number;
  unit: MassUnit;
  actual: number;
  weighingResult: WeighingResultState;
  lot: string;
  container: string;
}

export interface BatchSummaryView {
  batchId: string;
  operator: string;
  lines: SummaryLine[];
  completedAt?: string;
}

export interface WeighingSession {
  sessionId: string;
  batch: BatchContext;
  operator: string;
  components: SessionComponent[];
  currentComponentId: string | null;
  selectedScaleId: string | null;
  selectedScaleLabel: string | null;
  status: 'active' | 'completed' | 'abandoned';
  /** True when every component is confirmed; write-back may proceed (ADR-001). */
  completionReady: boolean;
  writeBackStatus: WriteBackStatus;
  printStatus: PrintStatus;
  consumptionIdempotencyKey: string;
  consumptionId: string | null;
  ticketId: string | null;
  summary: BatchSummaryView | null;
  completedAt: string | null;
  updatedAt: string;
  createdAt: string;
}

export interface ProgressView {
  completed: SessionComponent[];
  current: SessionComponent | null;
  outstanding: SessionComponent[];
}

export interface EvaluationView {
  net: number;
  unit: MassUnit;
  resultState: WeighingResultState;
  remaining: number;
  surplusVsTarget: number;
  surplusVsMax: number;
  confirmEnabled: boolean;
  tareAllowed: boolean;
  compensationEnabled: false;
  messages: string[];
  progress: ProgressView;
  band: ToleranceBand;
  scaleId: string | null;
}

/** Training epsilon: precision display in grams; floor uses kg-scaled equivalent. */
export const NEAR_ZERO_G = 0.05;
