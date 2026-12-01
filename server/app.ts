import express from 'express';
import cors from 'cors';
import { DummyOrgaTexAdapter } from './adapters/orgatex/DummyOrgaTexAdapter.js';
import type { OrgaTexAdapter } from './adapters/orgatex/OrgaTexAdapter.js';
import { DummyScaleAdapter } from './adapters/scale/DummyScaleAdapter.js';
import type { ScaleAdapter } from './adapters/scale/ScaleAdapter.js';
import { DummyScannerAdapter } from './adapters/scanner/DummyScannerAdapter.js';
import type { ScannerAdapter } from './adapters/scanner/ScannerAdapter.js';
import { DummyPrinterAdapter } from './adapters/printer/DummyPrinterAdapter.js';
import type { PrinterAdapter } from './adapters/printer/PrinterAdapter.js';
import { ConsumptionStore } from './storage/consumptionStore.js';
import { TicketStore } from './storage/ticketStore.js';
import { createBatchesRouter, orgatexErrorHandler } from './routes/batches.js';
import { createScalesRouter, scaleErrorHandler } from './routes/scales.js';
import { createScannerRouter, scannerErrorHandler } from './routes/scanner.js';
import { createTicketsRouter, printerErrorHandler } from './routes/tickets.js';
import { createSessionsRouter, weighingErrorHandler } from './routes/sessions.js';
import { WeighingService } from './weighing/app/WeighingService.js';
import {
  createOrgaTexPort,
  createPrinterPort,
  createScalePort,
  createScannerPort,
} from './weighing/infra/DummyPorts.js';
import { JsonSessionStore } from './weighing/infra/JsonSessionStore.js';
import { JsonWeighingRecordStore } from './weighing/infra/JsonWeighingRecordStore.js';
import type { SessionRepository } from './weighing/ports/ports.js';
import type { WeighingRecordRepository } from './weighing/ports/ports.js';

export function createApp(options?: {
  store?: ConsumptionStore;
  adapter?: OrgaTexAdapter;
  scaleAdapter?: ScaleAdapter;
  scannerAdapter?: ScannerAdapter;
  printerAdapter?: PrinterAdapter;
  ticketStore?: TicketStore;
  sessionStore?: SessionRepository;
  weighingRecordStore?: WeighingRecordRepository;
  weighingService?: WeighingService;
}): express.Express {
  const store = options?.store ?? new ConsumptionStore();
  const adapter = options?.adapter ?? new DummyOrgaTexAdapter(store);
  const scaleAdapter = options?.scaleAdapter ?? new DummyScaleAdapter();
  const ticketStore = options?.ticketStore ?? new TicketStore();
  const scannerAdapter = options?.scannerAdapter ?? new DummyScannerAdapter();
  const printerAdapter =
    options?.printerAdapter ?? new DummyPrinterAdapter(ticketStore);
  const sessionStore = options?.sessionStore ?? new JsonSessionStore();
  const weighingRecordStore =
    options?.weighingRecordStore ?? new JsonWeighingRecordStore();

  const weighingService =
    options?.weighingService ??
    new WeighingService(
      createOrgaTexPort(adapter),
      createScalePort(scaleAdapter),
      createScannerPort(scannerAdapter),
      sessionStore,
      weighingRecordStore,
      createPrinterPort(printerAdapter),
    );

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'weighingms-api' });
  });

  app.use('/api', createBatchesRouter(adapter, store));
  app.use('/api', createScalesRouter(scaleAdapter));
  app.use('/api', createScannerRouter(scannerAdapter));
  app.use('/api', createTicketsRouter(printerAdapter));
  app.use('/api', createSessionsRouter(weighingService));

  app.use(orgatexErrorHandler);
  app.use(scaleErrorHandler);
  app.use(scannerErrorHandler);
  app.use(printerErrorHandler);
  app.use(weighingErrorHandler);

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error(err);
      res.status(500).json({
        error: 'INTERNAL_ERROR',
        message: err instanceof Error ? err.message : 'Unexpected error',
      });
    },
  );

  return app;
}
