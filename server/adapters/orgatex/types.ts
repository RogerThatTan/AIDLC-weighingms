export type MassUnit = 'g' | 'kg';

export interface BatchSummary {
  id: string;
  order: string;
  machine: string;
  fabric: string;
  lotWeightKg: number;
  shade: string;
  componentCount: number;
  status: string;
  recipeId: string;
  /** Training-only: Dummy OrgaTEX rejects consumption write-back for this batch. */
  forceWritebackFailure?: boolean;
}

export interface RecipeComponent {
  id: string;
  /** 1-based recipe sequence */
  order: number;
  name: string;
  code: string;
  target: number;
  unit: MassUnit;
  /** Absolute tolerance around target (same unit as target). */
  tolerance: number;
  min: number;
  max: number;
  lot: string;
  container: string;
  tare: number;
  /** Scale-selection input hint for later bolts. */
  scaleHint: string;
}

export interface Recipe {
  batchId: string;
  recipeId: string;
  shade: string;
  components: RecipeComponent[];
}

export interface ConsumptionLine {
  componentId: string;
  code: string;
  name?: string;
  actualWeight: number;
  unit: MassUnit;
  lot?: string;
  container?: string;
  tare?: number;
  weighingResult?: string;
}

export interface ConsumptionPayload {
  batchId: string;
  operator?: string;
  completedAt?: string;
  /** Session-scoped key — retries must not append a second record (bolt 005 ADR-002). */
  idempotencyKey?: string;
  components: ConsumptionLine[];
}

export interface ConsumptionRecord extends ConsumptionPayload {
  id: string;
  writtenAt: string;
}

export interface OrgaTexSeedFile {
  batches: BatchSummary[];
  recipes: Record<string, Recipe>;
}

export class OrgaTexNotFoundError extends Error {
  readonly code = 'ORGATEX_NOT_FOUND';

  constructor(message: string) {
    super(message);
    this.name = 'OrgaTexNotFoundError';
  }
}

export class OrgaTexUnavailableError extends Error {
  readonly code = 'ORGATEX_UNAVAILABLE';

  constructor(message: string) {
    super(message);
    this.name = 'OrgaTexUnavailableError';
  }
}

export class OrgaTexWritebackError extends Error {
  readonly code = 'ORGATEX_WRITEBACK_FAILED';

  constructor(message: string) {
    super(message);
    this.name = 'OrgaTexWritebackError';
  }
}
