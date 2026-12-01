import { Router, type Request, type Response, type NextFunction } from 'express';
import type { PrinterAdapter } from '../adapters/printer/PrinterAdapter.js';
import {
  PrinterUnavailableError,
  TicketValidationError,
} from '../adapters/printer/types.js';

export function createTicketsRouter(adapter: PrinterAdapter): Router {
  const router = Router();

  router.get('/printer/status', async (_req, res, next) => {
    try {
      const printer = await adapter.getStatus();
      res.json({ printer });
    } catch (err) {
      next(err);
    }
  });

  router.post('/printer/training-status', async (req, res, next) => {
    try {
      const printer = await adapter.setTrainingStatus(req.body?.status);
      res.json({ printer });
    } catch (err) {
      next(err);
    }
  });

  router.post('/tickets', async (req, res, next) => {
    try {
      const ticket = await adapter.printTicket(req.body);
      res.status(200).json({
        ok: true,
        ticketId: ticket.id,
        printStatus: ticket.printStatus,
        printedAt: ticket.printedAt,
        preview: ticket.preview,
        ticket,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/tickets', async (_req, res, next) => {
    try {
      const tickets = await adapter.listTickets();
      res.json({ tickets });
    } catch (err) {
      next(err);
    }
  });

  router.get('/tickets/:ticketId', async (req, res, next) => {
    try {
      const ticket = await adapter.getTicket(req.params.ticketId);
      if (!ticket) {
        res.status(404).json({ error: 'TICKET_NOT_FOUND', message: 'Ticket not found' });
        return;
      }
      res.json({ ticket });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function printerErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof TicketValidationError) {
    res.status(400).json({ error: err.code, message: err.message });
    return;
  }
  if (err instanceof PrinterUnavailableError) {
    res.status(503).json({ error: err.code, message: err.message });
    return;
  }
  next(err);
}
