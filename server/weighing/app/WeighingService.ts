import { randomUUID } from 'node:crypto';
import {
  OrgaTexWritebackError,
  OrgaTexUnavailableError,
} from '../../adapters/orgatex/types.js';
import { PrinterUnavailableError, TicketValidationError } from '../../adapters/printer/types.js';
import {
  BatchIncompleteError,
  ConfirmRejectedError,
  OperatorRequiredError,
  PrintFailedError,
  SessionNotFoundError,
  TareBlockedError,
  WritebackFailedError,
  WritebackRequiredError,
} from '../domain/errors.js';
import { buildEvaluationFlags } from '../domain/policies.js';
import {
  createSessionFromRecipe,
  currentComponent,
  markComponentCompleted,
  progressView,
  touchSession,
} from '../domain/session.js';
import { allComponentsConfirmed, buildBatchSummary } from '../domain/summary.js';
import type {
  BatchSummaryView,
  EvaluationView,
  WeighingRecord,
  WeighingSession,
} from '../domain/types.js';
import type {
  OrgaTexPort,
  PrinterPort,
  ScalePort,
  ScannerPort,
  SessionRepository,
  WeighingRecordRepository,
} from '../ports/ports.js';

export class WeighingService {
  constructor(
    private readonly orgatex: OrgaTexPort,
    private readonly scale: ScalePort,
    private readonly scanner: ScannerPort,
    private readonly sessions: SessionRepository,
    private readonly records: WeighingRecordRepository,
    private readonly printer: PrinterPort,
  ) {}

  async startSession(input: {
    batchId: string;
    operator: string;
    scannedBatchCode?: string;
  }): Promise<{ session: WeighingSession; progress: ReturnType<typeof progressView> }> {
    if (!input.operator?.trim()) throw new OperatorRequiredError();

    if (input.scannedBatchCode) {
      await this.scanner.verify({
        kind: 'batch',
        expectedCode: input.batchId,
        scannedCode: input.scannedBatchCode,
      });
    }

    const batch = await this.orgatex.getBatch(input.batchId);
    const recipe = await this.orgatex.getRecipe(input.batchId);
    const session = createSessionFromRecipe(
      {
        batchId: batch.id,
        order: batch.order,
        machine: batch.machine,
        shade: batch.shade,
        fabric: batch.fabric,
      },
      input.operator,
      recipe.components,
    );
    await this.sessions.save(session);
    return { session, progress: progressView(session) };
  }

  async getSession(sessionId: string): Promise<{
    session: WeighingSession;
    progress: ReturnType<typeof progressView>;
    records: WeighingRecord[];
    summary: BatchSummaryView | null;
    orgatexConfirmed: boolean;
  }> {
    const session = await this.requireSession(sessionId);
    const records = await this.records.listForSession(sessionId);
    const summary = this.resolveSummary(session, records);
    return {
      session,
      progress: progressView(session),
      records,
      summary,
      orgatexConfirmed: session.writeBackStatus === 'succeeded',
    };
  }

  async getSummary(sessionId: string): Promise<{
    summary: BatchSummaryView;
    writeBackStatus: WeighingSession['writeBackStatus'];
    printStatus: WeighingSession['printStatus'];
    orgatexConfirmed: boolean;
  }> {
    const session = await this.requireSession(sessionId);
    const records = await this.records.listForSession(sessionId);
    const summary = buildBatchSummary(session, records);
    return {
      summary,
      writeBackStatus: session.writeBackStatus,
      printStatus: session.printStatus,
      orgatexConfirmed: session.writeBackStatus === 'succeeded',
    };
  }

  async selectScale(sessionId: string): Promise<{
    session: WeighingSession;
    selection: { scaleId: string; label: string; class: string; target: number; unit: string };
  }> {
    let session = await this.requireSession(sessionId);
    const cur = currentComponent(session);
    const selection = await this.scale.selectScale({
      target: cur.band.target,
      unit: cur.band.unit,
    });
    session = touchSession(session, {
      selectedScaleId: selection.scaleId,
      selectedScaleLabel: selection.label,
    });
    await this.sessions.save(session);
    return {
      session,
      selection: {
        ...selection,
        target: cur.band.target,
        unit: cur.band.unit,
      },
    };
  }

  async evaluate(sessionId: string): Promise<EvaluationView> {
    const session = await this.requireSession(sessionId);
    const cur = currentComponent(session);
    if (!session.selectedScaleId) {
      const selected = await this.selectScale(sessionId);
      return this.evaluate(selected.session.sessionId);
    }
    const weight = await this.scale.getWeight(session.selectedScaleId);
    const net = coerceToBandUnit(weight.net, weight.unit, cur.band.unit);
    const flags = buildEvaluationFlags(net, cur.band);
    return {
      net,
      unit: cur.band.unit,
      ...flags,
      progress: progressView(session),
      band: cur.band,
      scaleId: session.selectedScaleId,
    };
  }

  async attemptTare(sessionId: string): Promise<EvaluationView> {
    const session = await this.requireSession(sessionId);
    if (!session.selectedScaleId) await this.selectScale(sessionId);
    const fresh = await this.requireSession(sessionId);
    const evaluation = await this.evaluate(fresh.sessionId);
    if (!evaluation.tareAllowed) {
      throw new TareBlockedError(evaluation.net, evaluation.unit);
    }
    await this.scale.tare(fresh.selectedScaleId!);
    return this.evaluate(fresh.sessionId);
  }

  async confirm(sessionId: string): Promise<{
    session: WeighingSession;
    record: WeighingRecord;
    progress: ReturnType<typeof progressView>;
  }> {
    let session = await this.requireSession(sessionId);
    const cur = currentComponent(session);
    if (!session.selectedScaleId) await this.selectScale(sessionId);
    session = await this.requireSession(sessionId);
    const evaluation = await this.evaluate(session.sessionId);
    if (!evaluation.confirmEnabled) {
      throw new ConfirmRejectedError(evaluation.resultState);
    }

    const record: WeighingRecord = {
      id: randomUUID(),
      sessionId: session.sessionId,
      batchId: session.batch.batchId,
      componentId: cur.id,
      code: cur.code,
      name: cur.name,
      actualWeight: evaluation.net,
      unit: evaluation.unit,
      weighingResult: 'within_range',
      operator: session.operator,
      lot: cur.lot,
      container: cur.container,
      tare: cur.recipeTare,
      scaleId: session.selectedScaleId!,
      target: cur.band.target,
      min: cur.band.min,
      max: cur.band.max,
      timestamp: new Date().toISOString(),
    };
    await this.records.append(record);
    session = markComponentCompleted(session, cur.id, record.id);
    await this.sessions.save(session);
    return { session, record, progress: progressView(session) };
  }

  async quitAttempt(sessionId: string): Promise<{
    session: WeighingSession;
    progress: ReturnType<typeof progressView>;
  }> {
    let session = await this.requireSession(sessionId);
    session = touchSession(session, {
      selectedScaleId: null,
      selectedScaleLabel: null,
    });
    await this.sessions.save(session);
    return { session, progress: progressView(session) };
  }

  /** Ordering A step 1: gate + write-back. Does not print. */
  async completeBatch(sessionId: string): Promise<{
    session: WeighingSession;
    summary: BatchSummaryView;
    writeBackStatus: WeighingSession['writeBackStatus'];
    consumptionId: string | null;
    orgatexConfirmed: boolean;
  }> {
    let session = await this.requireSession(sessionId);
    if (!allComponentsConfirmed(session)) {
      throw new BatchIncompleteError();
    }
    session = touchSession(session, { completionReady: true });
    await this.sessions.save(session);
    return this.performWriteback(session.sessionId);
  }

  /** Retry write-back when pending/failed (ADR-001/002). */
  async retryWriteback(sessionId: string): Promise<{
    session: WeighingSession;
    summary: BatchSummaryView;
    writeBackStatus: WeighingSession['writeBackStatus'];
    consumptionId: string | null;
    orgatexConfirmed: boolean;
  }> {
    const session = await this.requireSession(sessionId);
    if (!session.completionReady && !allComponentsConfirmed(session)) {
      throw new BatchIncompleteError();
    }
    return this.performWriteback(sessionId);
  }

  /** Ordering A step 2: print only after write-back succeeded. */
  async printTicket(sessionId: string): Promise<{
    session: WeighingSession;
    ticketId: string;
    printStatus: WeighingSession['printStatus'];
    preview: unknown;
  }> {
    let session = await this.requireSession(sessionId);
    if (session.writeBackStatus !== 'succeeded') {
      throw new WritebackRequiredError();
    }

    if (session.printStatus === 'succeeded' && session.ticketId) {
      return {
        session,
        ticketId: session.ticketId,
        printStatus: 'succeeded',
        preview: { note: 'idempotent return; ticket already printed', ticketId: session.ticketId },
      };
    }

    const records = await this.records.listForSession(sessionId);
    const summary = this.resolveSummary(session, records) ?? buildBatchSummary(session, records);
    const payload = {
      batchId: session.batch.batchId,
      order: session.batch.order,
      machine: session.batch.machine,
      shade: session.batch.shade,
      date: session.completedAt ?? new Date().toISOString(),
      operator: session.operator,
      barcode: session.batch.batchId,
      allWithinTolerance: summary.lines.every((l) => l.weighingResult === 'within_range'),
      components: summary.lines.map((l) => ({
        code: l.code,
        name: l.name,
        target: l.target,
        actual: l.actual,
        unit: l.unit,
      })),
    };

    session = touchSession(session, { printStatus: 'pending' });
    await this.sessions.save(session);

    try {
      const printed = await this.printer.printTicket(payload);
      session = touchSession(session, {
        printStatus: 'succeeded',
        ticketId: printed.ticketId,
      });
      await this.sessions.save(session);
      return {
        session,
        ticketId: printed.ticketId,
        printStatus: 'succeeded',
        preview: printed.preview,
      };
    } catch (err) {
      session = touchSession(session, { printStatus: 'failed' });
      await this.sessions.save(session);
      const message = err instanceof Error ? err.message : 'Print failed';
      if (err instanceof PrinterUnavailableError || err instanceof TicketValidationError) {
        throw new PrintFailedError(message);
      }
      throw new PrintFailedError(message);
    }
  }

  private async performWriteback(sessionId: string): Promise<{
    session: WeighingSession;
    summary: BatchSummaryView;
    writeBackStatus: WeighingSession['writeBackStatus'];
    consumptionId: string | null;
    orgatexConfirmed: boolean;
  }> {
    let session = await this.requireSession(sessionId);
    if (!allComponentsConfirmed(session)) {
      throw new BatchIncompleteError();
    }

    const records = await this.records.listForSession(sessionId);
    const summary = buildBatchSummary(session, records);

    // ADR-002: short-circuit if already succeeded
    if (session.writeBackStatus === 'succeeded' && session.consumptionId) {
      const cached = { ...summary, completedAt: session.completedAt ?? summary.completedAt };
      return {
        session,
        summary: session.summary ?? cached,
        writeBackStatus: 'succeeded',
        consumptionId: session.consumptionId,
        orgatexConfirmed: true,
      };
    }

    const completedAt = session.completedAt ?? new Date().toISOString();
    const idempotencyKey = session.consumptionIdempotencyKey || session.sessionId;

    session = touchSession(session, {
      completionReady: true,
      writeBackStatus: 'pending',
      consumptionIdempotencyKey: idempotencyKey,
      summary,
    });
    await this.sessions.save(session);

    try {
      const result = await this.orgatex.postConsumption({
        batchId: session.batch.batchId,
        idempotencyKey,
        operator: session.operator,
        completedAt,
        components: summary.lines.map((l) => ({
          componentId: l.componentId,
          code: l.code,
          name: l.name,
          actualWeight: l.actual,
          unit: l.unit,
          lot: l.lot,
          container: l.container,
          weighingResult: l.weighingResult,
        })),
      });

      const finalSummary = { ...summary, completedAt };
      session = touchSession(session, {
        status: 'completed',
        writeBackStatus: 'succeeded',
        consumptionId: result.consumptionId,
        completedAt,
        summary: finalSummary,
      });
      await this.sessions.save(session);
      return {
        session,
        summary: finalSummary,
        writeBackStatus: 'succeeded',
        consumptionId: result.consumptionId,
        orgatexConfirmed: true,
      };
    } catch (err) {
      session = touchSession(session, {
        writeBackStatus: 'failed',
        status: 'active',
        summary,
      });
      await this.sessions.save(session);
      const message = err instanceof Error ? err.message : 'Write-back failed';
      if (err instanceof OrgaTexWritebackError || err instanceof OrgaTexUnavailableError) {
        throw new WritebackFailedError(message);
      }
      throw new WritebackFailedError(message);
    }
  }

  private resolveSummary(
    session: WeighingSession,
    records: WeighingRecord[],
  ): BatchSummaryView | null {
    if (session.summary) return session.summary;
    if (!allComponentsConfirmed(session)) return null;
    try {
      return buildBatchSummary(session, records);
    } catch {
      return null;
    }
  }

  private async requireSession(sessionId: string): Promise<WeighingSession> {
    const session = await this.sessions.get(sessionId);
    if (!session) throw new SessionNotFoundError(sessionId);
    return session;
  }
}

function coerceToBandUnit(net: number, from: 'g' | 'kg', to: 'g' | 'kg'): number {
  if (from === to) return net;
  if (from === 'g' && to === 'kg') return net / 1000;
  return net * 1000;
}
