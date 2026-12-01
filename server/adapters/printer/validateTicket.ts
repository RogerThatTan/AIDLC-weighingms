import type { TicketPayload } from './types.js';
import { TicketValidationError } from './types.js';

const REQUIRED_STRINGS: Array<keyof TicketPayload> = [
  'batchId',
  'order',
  'machine',
  'shade',
  'date',
  'operator',
  'barcode',
];

export function validateTicketPayload(input: unknown): TicketPayload {
  if (!input || typeof input !== 'object') {
    throw new TicketValidationError('Ticket payload must be an object');
  }
  const body = input as Record<string, unknown>;

  for (const key of REQUIRED_STRINGS) {
    const value = body[key];
    if (typeof value !== 'string' || value.trim() === '') {
      throw new TicketValidationError(`Ticket field "${key}" is required`);
    }
  }

  if (!Array.isArray(body.components) || body.components.length === 0) {
    throw new TicketValidationError('Ticket components[] is required and must be non-empty');
  }

  const components = body.components.map((raw, index) => {
    if (!raw || typeof raw !== 'object') {
      throw new TicketValidationError(`components[${index}] must be an object`);
    }
    const line = raw as Record<string, unknown>;
    if (typeof line.name !== 'string' || line.name.trim() === '') {
      throw new TicketValidationError(`components[${index}].name is required`);
    }
    if (typeof line.target !== 'number' || Number.isNaN(line.target)) {
      throw new TicketValidationError(`components[${index}].target must be a number`);
    }
    if (typeof line.actual !== 'number' || Number.isNaN(line.actual)) {
      throw new TicketValidationError(`components[${index}].actual must be a number`);
    }
    if (line.unit !== 'g' && line.unit !== 'kg') {
      throw new TicketValidationError(`components[${index}].unit must be g or kg`);
    }
    return {
      code: typeof line.code === 'string' ? line.code : undefined,
      name: line.name.trim(),
      target: line.target,
      actual: line.actual,
      unit: line.unit as 'g' | 'kg',
    };
  });

  return {
    batchId: String(body.batchId).trim(),
    order: String(body.order).trim(),
    machine: String(body.machine).trim(),
    shade: String(body.shade).trim(),
    date: String(body.date).trim(),
    operator: String(body.operator).trim(),
    barcode: String(body.barcode).trim(),
    components,
    allWithinTolerance:
      typeof body.allWithinTolerance === 'boolean' ? body.allWithinTolerance : undefined,
  };
}

export function renderTicketPreview(payload: TicketPayload): {
  title: string;
  lines: string[];
  barcode: string;
} {
  const lines = [
    `BATCH   ${payload.batchId}`,
    `ORDER   ${payload.order}`,
    `MACHINE ${payload.machine}`,
    `SHADE   ${payload.shade}`,
    `DATE    ${payload.date}`,
    `OPER.   ${payload.operator}`,
    '---',
    'COMPONENT          TGT      ACT',
    ...payload.components.map((c) => {
      const label = (c.code ? `${c.code} ` : '') + c.name;
      return `${label}  ${c.target}  ${c.actual} ${c.unit}`;
    }),
  ];
  if (payload.allWithinTolerance != null) {
    lines.push('---');
    lines.push(
      payload.allWithinTolerance ? 'ALL WITHIN TOLERANCE' : 'NOT ALL WITHIN TOLERANCE',
    );
  }
  lines.push('---');
  lines.push(payload.barcode);

  return {
    title: 'FCI DYEING — WEIGHING TICKET',
    lines,
    barcode: payload.barcode,
  };
}
