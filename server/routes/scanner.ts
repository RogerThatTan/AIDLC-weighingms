import { Router, type Request, type Response, type NextFunction } from 'express';
import type { ScannerAdapter } from '../adapters/scanner/ScannerAdapter.js';
import {
  ScannerMismatchError,
  ScannerUnavailableError,
  ScannerValidationError,
} from '../adapters/scanner/types.js';

export function createScannerRouter(adapter: ScannerAdapter): Router {
  const router = Router();

  router.get('/scanner/status', async (_req, res, next) => {
    try {
      const scanner = await adapter.getStatus();
      res.json({ scanner });
    } catch (err) {
      next(err);
    }
  });

  router.post('/scanner/training-status', async (req, res, next) => {
    try {
      const scanner = await adapter.setTrainingStatus(req.body?.status);
      res.json({ scanner });
    } catch (err) {
      next(err);
    }
  });

  router.post('/scanner/verify', async (req, res, next) => {
    try {
      const body = req.body ?? {};
      const result = await adapter.verify({
        kind: body.kind,
        expectedCode: body.expectedCode,
        scannedCode: body.scannedCode,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function scannerErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof ScannerValidationError) {
    res.status(400).json({ error: err.code, message: err.message });
    return;
  }
  if (err instanceof ScannerMismatchError) {
    res.status(409).json({ error: err.code, message: err.message });
    return;
  }
  if (err instanceof ScannerUnavailableError) {
    res.status(503).json({ error: err.code, message: err.message });
    return;
  }
  next(err);
}
