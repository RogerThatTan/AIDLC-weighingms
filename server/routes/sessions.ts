import { Router, type Request, type Response, type NextFunction } from 'express';
import { WeighingService } from '../weighing/app/WeighingService.js';
import { WeighingDomainError } from '../weighing/domain/errors.js';

export function createSessionsRouter(service: WeighingService): Router {
  const router = Router();

  router.post('/sessions', async (req, res, next) => {
    try {
      const body = req.body ?? {};
      const result = await service.startSession({
        batchId: body.batchId,
        operator: body.operator,
        scannedBatchCode: body.scannedBatchCode,
      });
      res.status(201).json({
        session: result.session,
        progress: result.progress,
        operator: result.session.operator,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/sessions/:sessionId', async (req, res, next) => {
    try {
      const result = await service.getSession(req.params.sessionId);
      res.json({
        session: result.session,
        progress: result.progress,
        records: result.records,
        operator: result.session.operator,
        summary: result.summary,
        writeBackStatus: result.session.writeBackStatus,
        printStatus: result.session.printStatus,
        consumptionId: result.session.consumptionId,
        ticketId: result.session.ticketId,
        orgatexConfirmed: result.orgatexConfirmed,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/sessions/:sessionId/summary', async (req, res, next) => {
    try {
      const result = await service.getSummary(req.params.sessionId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/sessions/:sessionId/select-scale', async (req, res, next) => {
    try {
      const result = await service.selectScale(req.params.sessionId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/sessions/:sessionId/evaluation', async (req, res, next) => {
    try {
      const evaluation = await service.evaluate(req.params.sessionId);
      res.json({ evaluation });
    } catch (err) {
      next(err);
    }
  });

  router.post('/sessions/:sessionId/tare', async (req, res, next) => {
    try {
      const evaluation = await service.attemptTare(req.params.sessionId);
      res.json({ evaluation });
    } catch (err) {
      next(err);
    }
  });

  router.post('/sessions/:sessionId/confirm', async (req, res, next) => {
    try {
      const result = await service.confirm(req.params.sessionId);
      res.json({
        session: result.session,
        progress: result.progress,
        record: result.record,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/sessions/:sessionId/quit-attempt', async (req, res, next) => {
    try {
      const result = await service.quitAttempt(req.params.sessionId);
      res.json({
        session: result.session,
        progress: result.progress,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/sessions/:sessionId/complete', async (req, res, next) => {
    try {
      const result = await service.completeBatch(req.params.sessionId);
      res.json({
        session: result.session,
        summary: result.summary,
        writeBackStatus: result.writeBackStatus,
        consumptionId: result.consumptionId,
        orgatexConfirmed: result.orgatexConfirmed,
        message: result.orgatexConfirmed ? 'Written to OrgaTEX CONFIRMED' : undefined,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/sessions/:sessionId/writeback', async (req, res, next) => {
    try {
      const result = await service.retryWriteback(req.params.sessionId);
      res.json({
        session: result.session,
        summary: result.summary,
        writeBackStatus: result.writeBackStatus,
        consumptionId: result.consumptionId,
        orgatexConfirmed: result.orgatexConfirmed,
        message: result.orgatexConfirmed ? 'Written to OrgaTEX CONFIRMED' : undefined,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/sessions/:sessionId/print', async (req, res, next) => {
    try {
      const result = await service.printTicket(req.params.sessionId);
      res.json({
        session: result.session,
        ticketId: result.ticketId,
        printStatus: result.printStatus,
        preview: result.preview,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function weighingErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof WeighingDomainError) {
    const status =
      err.code === 'SESSION_NOT_FOUND'
        ? 404
        : err.code === 'OPERATOR_REQUIRED' || err.code === 'SUMMARY_NOT_READY'
          ? 400
          : err.code === 'WRITEBACK_FAILED' || err.code === 'PRINT_FAILED'
            ? 503
            : 409;
    res.status(status).json({ error: err.code, message: err.message });
    return;
  }
  next(err);
}
