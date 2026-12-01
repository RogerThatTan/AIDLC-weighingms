import type {
  DeviceStatusCode,
  PrinterDeviceInfo,
  TicketPayload,
  TicketRecord,
} from './types.js';

export interface PrinterAdapter {
  getStatus(): Promise<PrinterDeviceInfo>;
  setTrainingStatus(status: DeviceStatusCode): Promise<PrinterDeviceInfo>;
  printTicket(payload: TicketPayload): Promise<TicketRecord>;
  listTickets(): Promise<TicketRecord[]>;
  getTicket(id: string): Promise<TicketRecord | null>;
}
