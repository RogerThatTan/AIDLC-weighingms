import type {
  MassUnit,
  WeighingRecord,
  WeighingSession,
} from '../domain/types.js';
import type { TicketPayload, TicketPreview } from '../../adapters/printer/types.js';

export interface OrgaTexPort {
  getBatch(batchId: string): Promise<{
    id: string;
    order: string;
    machine: string;
    shade: string;
    fabric?: string;
  }>;
  getRecipe(batchId: string): Promise<{
    components: Array<{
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
    }>;
  }>;
  postConsumption(input: {
    batchId: string;
    idempotencyKey: string;
    operator: string;
    completedAt: string;
    components: Array<{
      componentId: string;
      code: string;
      name?: string;
      actualWeight: number;
      unit: MassUnit;
      lot?: string;
      container?: string;
      tare?: number;
      weighingResult?: string;
    }>;
  }): Promise<{ consumptionId: string }>;
}

export interface ScalePort {
  selectScale(input: {
    target: number;
    unit: MassUnit;
  }): Promise<{ scaleId: string; label: string; class: string }>;
  getWeight(scaleId: string): Promise<{ net: number; unit: MassUnit }>;
  tare(scaleId: string): Promise<void>;
}

export interface ScannerPort {
  verify(input: {
    kind: 'batch' | 'material';
    expectedCode: string;
    scannedCode: string;
  }): Promise<void>;
}

export interface PrinterPort {
  printTicket(payload: TicketPayload): Promise<{
    ticketId: string;
    printStatus: 'printed';
    preview: TicketPreview;
  }>;
}

export interface SessionRepository {
  save(session: WeighingSession): Promise<void>;
  get(sessionId: string): Promise<WeighingSession | null>;
  list(): Promise<WeighingSession[]>;
}

export interface WeighingRecordRepository {
  append(record: WeighingRecord): Promise<void>;
  listForSession(sessionId: string): Promise<WeighingRecord[]>;
  listAll(): Promise<WeighingRecord[]>;
}
