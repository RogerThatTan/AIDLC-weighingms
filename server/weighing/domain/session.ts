import { randomUUID } from 'node:crypto';
import type {
  BatchContext,
  ProgressView,
  RecipeLineSeed,
  SessionComponent,
  WeighingSession,
} from './types.js';
import { NoCurrentComponentError, ProgressionLockedError } from './errors.js';

export function progressView(session: WeighingSession): ProgressView {
  const completed = session.components
    .filter((c) => c.progress === 'completed')
    .sort((a, b) => a.order - b.order);
  const current = session.components.find((c) => c.progress === 'current') ?? null;
  const outstanding = session.components
    .filter((c) => c.progress === 'outstanding')
    .sort((a, b) => a.order - b.order);
  return { completed, current, outstanding };
}

export function currentComponent(session: WeighingSession): SessionComponent {
  const cur = session.components.find((c) => c.progress === 'current');
  if (!cur) throw new NoCurrentComponentError();
  return cur;
}

export function createSessionFromRecipe(
  batch: BatchContext,
  operator: string,
  lines: RecipeLineSeed[],
): WeighingSession {
  const sorted = [...lines].sort((a, b) => a.order - b.order);
  const components: SessionComponent[] = sorted.map((line, index) => ({
    id: line.id,
    order: line.order,
    name: line.name,
    code: line.code,
    band: {
      min: line.min,
      target: line.target,
      max: line.max,
      unit: line.unit,
    },
    lot: line.lot,
    container: line.container,
    recipeTare: line.tare,
    scaleHint: line.scaleHint,
    progress: index === 0 ? 'current' : 'outstanding',
  }));

  const now = new Date().toISOString();
  const sessionId = randomUUID();
  return {
    sessionId,
    batch,
    operator: operator.trim(),
    components,
    currentComponentId: components[0]?.id ?? null,
    selectedScaleId: null,
    selectedScaleLabel: null,
    status: 'active',
    completionReady: components.length === 0,
    writeBackStatus: 'not_started',
    printStatus: 'not_started',
    consumptionIdempotencyKey: sessionId,
    consumptionId: null,
    ticketId: null,
    summary: null,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function markComponentCompleted(
  session: WeighingSession,
  componentId: string,
  weighingRecordId: string,
): WeighingSession {
  const components = session.components.map((c) => ({ ...c }));
  const idx = components.findIndex((c) => c.id === componentId);
  if (idx < 0) throw new ProgressionLockedError(`Unknown component ${componentId}`);
  if (components[idx].progress !== 'current') {
    throw new ProgressionLockedError('Only the current component can be confirmed');
  }
  components[idx] = {
    ...components[idx],
    progress: 'completed',
    weighingRecordId,
  };

  const next = components.find((c) => c.progress === 'outstanding');
  if (next) {
    next.progress = 'current';
  }

  const current = components.find((c) => c.progress === 'current') ?? null;
  const allDone = components.every((c) => c.progress === 'completed');
  const now = new Date().toISOString();
  return {
    ...session,
    components,
    currentComponentId: current?.id ?? null,
    selectedScaleId: null,
    selectedScaleLabel: null,
    // ADR-001: session.status becomes completed only after successful write-back
    status: 'active',
    completionReady: allDone,
    updatedAt: now,
  };
}

export function touchSession(session: WeighingSession, patch: Partial<WeighingSession>): WeighingSession {
  return {
    ...session,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
}
