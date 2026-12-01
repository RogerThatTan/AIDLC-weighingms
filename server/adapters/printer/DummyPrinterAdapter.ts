import { randomUUID } from 'node:crypto';
import { config } from '../../config.js';
import type { TicketStore } from '../../storage/ticketStore.js';
import type { PrinterAdapter } from './PrinterAdapter.js';
import { renderTicketPreview, validateTicketPayload } from './validateTicket.js';
import type {
  DeviceStatusCode,
  PrinterDeviceInfo,
  TicketPayload,
  TicketRecord,
} from './types.js';
import { PrinterUnavailableError, TicketValidationError } from './types.js';

export class DummyPrinterAdapter implements PrinterAdapter {
  private status: DeviceStatusCode = 'READY';

  constructor(
    private readonly store: TicketStore,
    private readonly options: {
      forceUnavailable?: boolean;
      initialStatus?: DeviceStatusCode;
    } = {},
  ) {
    if (options.initialStatus) this.status = options.initialStatus;
  }

  private assertReady(): void {
    if (this.options.forceUnavailable ?? config.forcePrinterUnavailable) {
      throw new PrinterUnavailableError('Dummy Printer is unavailable (training flag)');
    }
    if (this.status === 'UNAVAILABLE' || this.status === 'FAULT') {
      throw new PrinterUnavailableError(`Dummy Printer status is ${this.status}`);
    }
  }

  async getStatus(): Promise<PrinterDeviceInfo> {
    const forced = this.options.forceUnavailable ?? config.forcePrinterUnavailable;
    return {
      id: 'printer-1',
      label: 'Dummy ticket printer',
      status: forced ? 'UNAVAILABLE' : this.status,
    };
  }

  async setTrainingStatus(status: DeviceStatusCode): Promise<PrinterDeviceInfo> {
    if (!['READY', 'FAULT', 'UNAVAILABLE'].includes(status)) {
      throw new TicketValidationError(`Invalid printer status: ${String(status)}`);
    }
    this.status = status;
    return this.getStatus();
  }

  async printTicket(payload: TicketPayload | unknown): Promise<TicketRecord> {
    this.assertReady();
    const valid = validateTicketPayload(payload);
    const preview = renderTicketPreview(valid);
    const record: TicketRecord = {
      id: randomUUID(),
      printStatus: 'printed',
      printedAt: new Date().toISOString(),
      payload: valid,
      preview,
    };
    await this.store.append(record);
    return record;
  }

  async listTickets(): Promise<TicketRecord[]> {
    return this.store.list();
  }

  async getTicket(id: string): Promise<TicketRecord | null> {
    return this.store.get(id);
  }
}
