import type { Evaluation } from '../api/client';

/** UI must never invent confirm enablement — trust server evaluation. */
export function isConfirmEnabled(evaluation: Pick<Evaluation, 'confirmEnabled'> | null): boolean {
  return evaluation?.confirmEnabled === true;
}

export function showCompensationDisabled(
  evaluation: Pick<Evaluation, 'resultState' | 'compensationEnabled'> | null,
): boolean {
  return evaluation?.resultState === 'overweight' && evaluation.compensationEnabled === false;
}
