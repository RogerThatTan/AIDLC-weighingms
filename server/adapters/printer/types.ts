export type DeviceStatusCode = 'READY' | 'FAULT' | 'UNAVAILABLE';

export type TicketPrintStatus = 'printed' | 'failed';

export interface TicketComponentLine {
  code?: string;
  name: string;
  target: number;
  actual: number;
  unit: 'g' | 'kg';
}

/** Caller-supplied ticket payload (assembled by weighing-station later). */
export interface TicketPayload {
  batchId: string;
  order: string;
  machine: string;
  shade: string;
  date: string;
  operator: string;
  barcode: string;
  components: TicketComponentLine[];
  allWithinTolerance?: boolean;
}

export interface TicketPreview {
  title: string;
  lines: string[];
  barcode: string;
}

export interface TicketRecord {
  id: string;
  printStatus: TicketPrintStatus;
  printedAt: string;
  payload: TicketPayload;
  preview: TicketPreview;
}

export interface PrinterDeviceInfo {
  id: string;
  label: string;
  status: DeviceStatusCode;
}

export class PrinterUnavailableError extends Error {
  readonly code = 'PRINTER_UNAVAILABLE';

  constructor(message: string) {
    super(message);
    this.name = 'PrinterUnavailableError';
  }
}

export class TicketValidationError extends Error {
  readonly code = 'TICKET_VALIDATION';

  constructor(message: string) {
    super(message);
    this.name = 'TicketValidationError';
  }
}
