import { create } from 'zustand';
import {
  ApiError,
  api,
  isTrainingUiEnabled,
  type BatchSummary,
  type Evaluation,
  type Session,
} from '../api/client';

export type Screen = 'select' | 'weigh' | 'done';

type State = {
  screen: Screen;
  operator: string;
  batches: BatchSummary[];
  selectedBatchId: string | null;
  session: Session | null;
  evaluation: Evaluation | null;
  scaleLabel: string | null;
  scaleClass: string | null;
  lastRecord: Record<string, unknown> | null;
  summaryLines: Array<Record<string, unknown>> | null;
  orgatexConfirmed: boolean;
  orgatexMessage: string | null;
  ticketPreview: { title: string; lines: string[]; barcode: string } | null;
  ticketId: string | null;
  error: string | null;
  loading: boolean;
  setOperator: (v: string) => void;
  loadBatches: () => Promise<void>;
  selectBatch: (id: string) => void;
  startWeighing: () => Promise<void>;
  pollEvaluation: () => Promise<void>;
  selectScale: () => Promise<void>;
  confirm: () => Promise<void>;
  tare: () => Promise<void>;
  quit: () => Promise<void>;
  completeBatch: () => Promise<void>;
  retryWriteback: () => Promise<void>;
  printTicket: () => Promise<void>;
  labSimulate: (mode: 'within' | 'below' | 'over') => Promise<void>;
  clearError: () => void;
  resetToSelect: () => void;
};

function failMessage(err: unknown): string {
  if (err instanceof ApiError) return `${err.code}: ${err.message}`;
  if (err instanceof Error) return err.message;
  return String(err);
}

export const useWeighingStore = create<State>((set, get) => ({
  screen: 'select',
  operator: '',
  batches: [],
  selectedBatchId: null,
  session: null,
  evaluation: null,
  scaleLabel: null,
  scaleClass: null,
  lastRecord: null,
  summaryLines: null,
  orgatexConfirmed: false,
  orgatexMessage: null,
  ticketPreview: null,
  ticketId: null,
  error: null,
  loading: false,

  setOperator: (v) => set({ operator: v }),
  clearError: () => set({ error: null }),

  resetToSelect: () =>
    set({
      screen: 'select',
      session: null,
      evaluation: null,
      scaleLabel: null,
      scaleClass: null,
      lastRecord: null,
      summaryLines: null,
      orgatexConfirmed: false,
      orgatexMessage: null,
      ticketPreview: null,
      ticketId: null,
      error: null,
    }),

  loadBatches: async () => {
    set({ loading: true, error: null });
    try {
      const data = await api.listBatches();
      set({ batches: data.batches, loading: false });
    } catch (err) {
      set({ loading: false, error: failMessage(err), batches: [] });
    }
  },

  selectBatch: (id) => set({ selectedBatchId: id }),

  startWeighing: async () => {
    const { selectedBatchId, operator } = get();
    if (!selectedBatchId) {
      set({ error: 'Select a batch first' });
      return;
    }
    if (!operator.trim()) {
      set({ error: 'OPERATOR_REQUIRED: enter operator identity' });
      return;
    }
    set({ loading: true, error: null });
    try {
      const started = await api.startSession(selectedBatchId, operator.trim());
      set({ session: started.session, screen: 'weigh', loading: false });
      await get().selectScale();
      await get().pollEvaluation();
    } catch (err) {
      set({ loading: false, error: failMessage(err) });
    }
  },

  selectScale: async () => {
    const sid = get().session?.sessionId;
    if (!sid) return;
    try {
      const res = await api.selectScale(sid);
      set({
        session: res.session,
        scaleLabel: res.selection.label,
        scaleClass: res.selection.class,
        error: null,
      });
    } catch (err) {
      set({ error: failMessage(err) });
    }
  },

  pollEvaluation: async () => {
    const sid = get().session?.sessionId;
    if (!sid || get().screen !== 'weigh') return;
    if (get().session?.completionReady) {
      set({ evaluation: null });
      return;
    }
    try {
      const res = await api.evaluation(sid);
      set({ evaluation: res.evaluation, error: null });
    } catch (err) {
      set({ error: failMessage(err) });
    }
  },

  confirm: async () => {
    const sid = get().session?.sessionId;
    if (!sid) return;
    set({ loading: true, error: null });
    try {
      const res = await api.confirm(sid);
      set({
        session: res.session,
        lastRecord: res.record,
        loading: false,
      });
      if (res.session.completionReady) {
        // Stay on weigh until operator completes; refresh eval not needed
        set({ evaluation: null });
      } else {
        await get().selectScale();
        await get().pollEvaluation();
      }
    } catch (err) {
      set({ loading: false, error: failMessage(err) });
    }
  },

  tare: async () => {
    const sid = get().session?.sessionId;
    if (!sid) return;
    try {
      const res = await api.tare(sid);
      set({ evaluation: res.evaluation, error: null });
    } catch (err) {
      set({ error: failMessage(err) });
    }
  },

  quit: async () => {
    const sid = get().session?.sessionId;
    if (!sid) return;
    try {
      const res = await api.quit(sid);
      set({ session: res.session, error: null });
      await get().selectScale();
      await get().pollEvaluation();
    } catch (err) {
      set({ error: failMessage(err) });
    }
  },

  completeBatch: async () => {
    const sid = get().session?.sessionId;
    if (!sid) return;
    set({ loading: true, error: null, orgatexMessage: null });
    try {
      const res = await api.complete(sid);
      set({
        session: res.session,
        summaryLines: res.summary.lines,
        orgatexConfirmed: res.orgatexConfirmed,
        orgatexMessage: res.message ?? null,
        screen: 'done',
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: failMessage(err), orgatexConfirmed: false });
    }
  },

  retryWriteback: async () => {
    const sid = get().session?.sessionId;
    if (!sid) return;
    set({ loading: true, error: null });
    try {
      const res = await api.writeback(sid);
      set({
        session: res.session,
        summaryLines: res.summary.lines,
        orgatexConfirmed: res.orgatexConfirmed,
        orgatexMessage: res.message ?? null,
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: failMessage(err), orgatexConfirmed: false });
    }
  },

  printTicket: async () => {
    const sid = get().session?.sessionId;
    if (!sid) return;
    set({ loading: true, error: null });
    try {
      const res = await api.print(sid);
      set({
        session: res.session,
        ticketId: res.ticketId,
        ticketPreview: res.preview,
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: failMessage(err) });
    }
  },

  labSimulate: async (mode) => {
    if (!isTrainingUiEnabled()) return;
    const ev = get().evaluation;
    const scaleId = ev?.scaleId;
    const band = ev?.band;
    if (!scaleId || !band) return;
    try {
      await api.setSimulator(scaleId, {
        mode,
        range: { min: band.min, target: band.target, max: band.max, unit: band.unit },
      });
      await get().pollEvaluation();
    } catch (err) {
      set({ error: failMessage(err) });
    }
  },
}));
