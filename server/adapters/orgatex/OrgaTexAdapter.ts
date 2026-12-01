import type {
  BatchSummary,
  ConsumptionPayload,
  ConsumptionRecord,
  Recipe,
} from './types.js';

/**
 * Boundary for OrgaTEX batch/recipe/consumption access.
 * Production would swap Dummy for a real SETEX client; training uses Dummy only.
 */
export interface OrgaTexAdapter {
  listBatches(): Promise<BatchSummary[]>;
  getBatch(batchId: string): Promise<BatchSummary>;
  getRecipe(batchId: string): Promise<Recipe>;
  postConsumption(payload: ConsumptionPayload): Promise<ConsumptionRecord>;
}
