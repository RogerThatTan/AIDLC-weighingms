import type { BatchSummaryView, SummaryLine, WeighingRecord, WeighingSession } from './types.js';
import { SummaryNotReadyError } from './errors.js';

export function allComponentsConfirmed(session: WeighingSession): boolean {
  return session.components.length > 0 && session.components.every((c) => c.progress === 'completed');
}

export function buildBatchSummary(
  session: WeighingSession,
  records: WeighingRecord[],
): BatchSummaryView {
  if (!allComponentsConfirmed(session)) {
    throw new SummaryNotReadyError();
  }

  const byComponent = new Map(records.map((r) => [r.componentId, r]));
  const lines: SummaryLine[] = [...session.components]
    .sort((a, b) => a.order - b.order)
    .map((c) => {
      const rec = byComponent.get(c.id);
      if (!rec) {
        throw new SummaryNotReadyError();
      }
      return {
        componentId: c.id,
        code: c.code,
        name: c.name,
        target: c.band.target,
        min: c.band.min,
        max: c.band.max,
        unit: c.band.unit,
        actual: rec.actualWeight,
        weighingResult: rec.weighingResult,
        lot: rec.lot,
        container: rec.container,
      };
    });

  return {
    batchId: session.batch.batchId,
    operator: session.operator,
    lines,
    completedAt: session.completedAt ?? undefined,
  };
}
