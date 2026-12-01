import { Router, type Request, type Response, type NextFunction } from 'express';
import type { OrgaTexAdapter } from '../adapters/orgatex/OrgaTexAdapter.js';
import type { ConsumptionStore } from '../storage/consumptionStore.js';
import {
  OrgaTexNotFoundError,
  OrgaTexUnavailableError,
  OrgaTexWritebackError,
} from '../adapters/orgatex/types.js';

export function createBatchesRouter(
  adapter: OrgaTexAdapter,
  store: ConsumptionStore,
): Router {
  const router = Router();

  router.get('/batches', async (_req, res, next) => {
    try {
      const batches = await adapter.listBatches();
      res.json({ batches });
    } catch (err) {
      next(err);
    }
  });

  router.get('/batches/:batchId', async (req, res, next) => {
    try {
      const batch = await adapter.getBatch(req.params.batchId);
      res.json({ batch });
    } catch (err) {
      next(err);
    }
  });

  router.get('/batches/:batchId/recipe', async (req, res, next) => {
    try {
      const recipe = await adapter.getRecipe(req.params.batchId);
      res.json({ recipe });
    } catch (err) {
      next(err);
    }
  });

  router.post('/batches/:batchId/consumption', async (req, res, next) => {
    try {
      const batchId = req.params.batchId;
      const body = req.body ?? {};
      const record = await adapter.postConsumption({
        batchId,
        operator: body.operator,
        completedAt: body.completedAt,
        idempotencyKey: body.idempotencyKey,
        components: body.components ?? [],
      });
      res.status(200).json({ ok: true, consumption: record });
    } catch (err) {
      next(err);
    }
  });

  /** Training inspect endpoint — not a production OrgaTEX surface. */
  router.get('/batches/:batchId/consumption', async (req, res, next) => {
    try {
      const records = await store.listForBatch(req.params.batchId);
      res.json({ records });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function orgatexErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof OrgaTexNotFoundError) {
    res.status(404).json({ error: err.code, message: err.message });
    return;
  }
  if (err instanceof OrgaTexUnavailableError) {
    res.status(503).json({ error: err.code, message: err.message });
    return;
  }
  if (err instanceof OrgaTexWritebackError) {
    res.status(502).json({ error: err.code, message: err.message });
    return;
  }

  next(err);
}
