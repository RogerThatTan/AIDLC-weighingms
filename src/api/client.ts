export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      (body as { error?: string }).error ?? 'HTTP_ERROR',
      (body as { message?: string }).message ?? `Request failed (${res.status})`,
      res.status,
    );
  }
  return body as T;
}

export type BatchSummary = {
  id: string;
  order: string;
  machine: string;
  fabric: string;
  lotWeightKg: number;
  shade: string;
  componentCount: number;
  status: string;
};

export type Evaluation = {
  net: number;
  unit: string;
  resultState: 'underweight' | 'within_range' | 'overweight';
  remaining: number;
  surplusVsTarget: number;
  surplusVsMax: number;
  confirmEnabled: boolean;
  tareAllowed: boolean;
  compensationEnabled: false;
  messages: string[];
  progress: {
    completed: ComponentRow[];
    current: ComponentRow | null;
    outstanding: ComponentRow[];
  };
  band: { min: number; target: number; max: number; unit: string };
  scaleId: string | null;
};

export type ComponentRow = {
  id: string;
  order: number;
  name: string;
  code: string;
  progress: 'completed' | 'current' | 'outstanding';
  band: { min: number; target: number; max: number; unit: string };
  lot: string;
  container: string;
  recipeTare: number;
};

export type Session = {
  sessionId: string;
  batch: { batchId: string; order: string; machine: string; shade: string };
  operator: string;
  status: string;
  completionReady: boolean;
  writeBackStatus: string;
  printStatus: string;
  consumptionId: string | null;
  ticketId: string | null;
  selectedScaleId: string | null;
  selectedScaleLabel: string | null;
  components: ComponentRow[];
  summary: unknown;
};

export const api = {
  listBatches: () => request<{ batches: BatchSummary[] }>('/api/batches'),
  startSession: (batchId: string, operator: string) =>
    request<{ session: Session; progress: Evaluation['progress']; operator: string }>(
      '/api/sessions',
      { method: 'POST', body: JSON.stringify({ batchId, operator }) },
    ),
  getSession: (sessionId: string) =>
    request<{
      session: Session;
      progress: Evaluation['progress'];
      records: unknown[];
      summary: unknown;
      orgatexConfirmed: boolean;
      writeBackStatus: string;
      printStatus: string;
    }>(`/api/sessions/${sessionId}`),
  selectScale: (sessionId: string) =>
    request<{
      session: Session;
      selection: { scaleId: string; label: string; class: string; target: number; unit: string };
    }>(`/api/sessions/${sessionId}/select-scale`, { method: 'POST' }),
  evaluation: (sessionId: string) =>
    request<{ evaluation: Evaluation }>(`/api/sessions/${sessionId}/evaluation`),
  tare: (sessionId: string) =>
    request<{ evaluation: Evaluation }>(`/api/sessions/${sessionId}/tare`, { method: 'POST' }),
  confirm: (sessionId: string) =>
    request<{ session: Session; progress: Evaluation['progress']; record: Record<string, unknown> }>(
      `/api/sessions/${sessionId}/confirm`,
      { method: 'POST' },
    ),
  quit: (sessionId: string) =>
    request<{ session: Session; progress: Evaluation['progress'] }>(
      `/api/sessions/${sessionId}/quit-attempt`,
      { method: 'POST' },
    ),
  complete: (sessionId: string) =>
    request<{
      session: Session;
      summary: { lines: Array<Record<string, unknown>> };
      writeBackStatus: string;
      consumptionId: string | null;
      orgatexConfirmed: boolean;
      message?: string;
    }>(`/api/sessions/${sessionId}/complete`, { method: 'POST' }),
  writeback: (sessionId: string) =>
    request<{
      session: Session;
      summary: { lines: Array<Record<string, unknown>> };
      writeBackStatus: string;
      consumptionId: string | null;
      orgatexConfirmed: boolean;
      message?: string;
    }>(`/api/sessions/${sessionId}/writeback`, { method: 'POST' }),
  print: (sessionId: string) =>
    request<{
      session: Session;
      ticketId: string;
      printStatus: string;
      preview: { title: string; lines: string[]; barcode: string };
    }>(`/api/sessions/${sessionId}/print`, { method: 'POST' }),
  setSimulator: (
    scaleId: string,
    body: { mode: string; range: { min: number; target: number; max: number; unit: string } },
  ) =>
    request(`/api/scales/${scaleId}/simulator`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  setScaleTrainingStatus: (scaleId: string, status: 'READY' | 'FAULT' | 'UNAVAILABLE') =>
    request(`/api/scales/${scaleId}/training-status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),
  setPrinterTrainingStatus: (status: 'READY' | 'FAULT' | 'UNAVAILABLE') =>
    request('/api/printer/training-status', {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),
  setScannerTrainingStatus: (status: 'READY' | 'FAULT' | 'UNAVAILABLE') =>
    request('/api/scanner/training-status', {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),
};

/** Visible in Vite DEV or when VITE_TRAINING=true (Playwright / lab demos). */
export function isTrainingUiEnabled(): boolean {
  return import.meta.env.DEV || import.meta.env.VITE_TRAINING === 'true';
}
