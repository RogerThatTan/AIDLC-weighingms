import { Router, type Request, type Response, type NextFunction } from 'express';
import type { ScaleAdapter } from '../adapters/scale/ScaleAdapter.js';
import {
  ScaleNotFoundError,
  ScaleUnavailableError,
  ScaleValidationError,
} from '../adapters/scale/types.js';

export function createScalesRouter(adapter: ScaleAdapter): Router {
  const router = Router();

  router.get('/scales', async (_req, res, next) => {
    try {
      const scales = await adapter.listScales();
      const precisionMaxKg = await adapter.getPrecisionMaxKg();
      res.json({ scales, precisionMaxKg });
    } catch (err) {
      next(err);
    }
  });

  router.post('/scales/select', async (req, res, next) => {
    try {
      const { target, unit } = req.body ?? {};
      const selection = await adapter.selectScale({ target, unit });
      res.json({ selection });
    } catch (err) {
      next(err);
    }
  });

  router.get('/scales/:scaleId/status', async (req, res, next) => {
    try {
      const scale = await adapter.getStatus(req.params.scaleId);
      res.json({ scale });
    } catch (err) {
      next(err);
    }
  });

  router.get('/scales/:scaleId/weight', async (req, res, next) => {
    try {
      const weight = await adapter.getWeight(req.params.scaleId);
      res.json({ weight });
    } catch (err) {
      next(err);
    }
  });

  router.post('/scales/:scaleId/tare', async (req, res, next) => {
    try {
      const result = await adapter.tare(req.params.scaleId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/scales/:scaleId/simulator', async (req, res, next) => {
    try {
      const body = req.body ?? {};
      const result = await adapter.runSimulator(req.params.scaleId, {
        mode: body.mode,
        range: body.range,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  /** Training-only: force READY / FAULT / UNAVAILABLE for FR-20 demos. */
  router.post('/scales/:scaleId/training-status', async (req, res, next) => {
    try {
      const scale = await adapter.setTrainingStatus(req.params.scaleId, req.body?.status);
      res.json({ scale });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function scaleErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof ScaleNotFoundError) {
    res.status(404).json({ error: err.code, message: err.message });
    return;
  }
  if (err instanceof ScaleUnavailableError) {
    res.status(503).json({ error: err.code, message: err.message });
    return;
  }
  if (err instanceof ScaleValidationError) {
    res.status(400).json({ error: err.code, message: err.message });
    return;
  }

  next(err);
}
