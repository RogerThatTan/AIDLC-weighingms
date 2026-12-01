import { useEffect } from 'react';
import { isTrainingUiEnabled } from '../api/client';
import { ComponentRail } from '../components/ComponentRail';
import { ScaleBadge } from '../components/ScaleBadge';
import { ToleranceBar } from '../components/ToleranceBar';
import { useWeighingStore } from '../store/weighingStore';
import styles from './WeighScreen.module.css';

const POLL_MS = 400;

export function WeighScreen() {
  const {
    session,
    evaluation,
    scaleLabel,
    scaleClass,
    error,
    loading,
    pollEvaluation,
    confirm,
    tare,
    quit,
    completeBatch,
    labSimulate,
  } = useWeighingStore();

  useEffect(() => {
    void pollEvaluation();
    const id = window.setInterval(() => {
      void pollEvaluation();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [pollEvaluation, session?.sessionId]);

  if (!session) return null;

  const current =
    evaluation?.progress.current ??
    session.components.find((c) => c.progress === 'current') ??
    null;
  const readyToComplete = session.completionReady && !evaluation?.progress.current;
  const overweight = evaluation?.resultState === 'overweight';
  const confirmEnabled = evaluation?.confirmEnabled === true;

  return (
    <div className={styles.stage} data-testid="weigh-screen">
      <ComponentRail
        progress={evaluation?.progress ?? null}
        shade={session.batch.shade}
        batchId={session.batch.batchId}
      />

      <section className={styles.weigh}>
        {error && (
          <div className={styles.error} role="alert" data-testid="error-banner">
            {error}
          </div>
        )}

        {readyToComplete ? (
          <div className={styles.completeGate} data-testid="complete-gate">
            <h2>All components confirmed</h2>
            <p>Proceed to OrgaTEX write-back (Ordering A), then print on the next screen.</p>
            <button
              type="button"
              className={styles.ok}
              disabled={loading}
              onClick={() => void completeBatch()}
              data-testid="complete-batch"
            >
              Complete batch · write-back
            </button>
          </div>
        ) : (
          <>
            <div className={styles.head}>
              <div className={styles.who}>
                <span className={styles.nm} data-testid="component-name">
                  {current?.name ?? '—'}
                </span>
                <span className={styles.meta}>
                  {current
                    ? `${current.code} · LOT ${current.lot} · CONTAINER ${current.container} · TARE ${current.recipeTare} g`
                    : ''}
                </span>
              </div>
              <ScaleBadge label={scaleLabel} scaleClass={scaleClass} />
            </div>

            {evaluation && (
              <>
                <div className={styles.readout}>
                  <div className={styles.cell} data-zone={evaluation.resultState}>
                    <span className={styles.k}>Weighed now</span>
                    <span className={styles.v}>
                      {evaluation.net.toFixed(3)} <span className={styles.u}>{evaluation.unit}</span>
                    </span>
                  </div>
                  <div className={styles.cell}>
                    <span className={styles.k}>Still to weigh</span>
                    <span className={styles.v}>
                      {Math.max(0, evaluation.remaining).toFixed(3)}{' '}
                      <span className={styles.u}>{evaluation.unit}</span>
                    </span>
                  </div>
                  <div className={styles.cell}>
                    <span className={styles.k}>Target</span>
                    <span className={styles.v}>
                      {evaluation.band.target} <span className={styles.u}>{evaluation.unit}</span>
                    </span>
                  </div>
                </div>

                <div className={styles.bandMeta} data-testid="band-meta">
                  Min {evaluation.band.min} · Target {evaluation.band.target} · Max{' '}
                  {evaluation.band.max} {evaluation.band.unit}
                </div>

                <ToleranceBar evaluation={evaluation} />

                {overweight && (
                  <div className={styles.surplus} data-testid="compensation-disabled">
                    <span className={styles.surplusH}>
                      Surplus vs max +{evaluation.surplusVsMax.toFixed(3)} {evaluation.unit} — over
                      tolerance
                    </span>
                    <p>
                      <strong>COMPENSATION DISABLED</strong> (training Option B). Remove surplus until
                      within range. Confirm stays disabled. No automatic recipe recalculation.
                    </p>
                    {evaluation.messages.map((m) => (
                      <p key={m} className={styles.msg}>
                        {m}
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.ok}
                disabled={!confirmEnabled || loading}
                onClick={() => void confirm()}
                data-testid="confirm-btn"
              >
                OK · Confirm
              </button>
              <button
                type="button"
                className={styles.key}
                disabled={evaluation?.tareAllowed === false || loading}
                onClick={() => void tare()}
                data-testid="tare-btn"
              >
                Re-tare
              </button>
              <button
                type="button"
                className={styles.ghost}
                onClick={() => void quit()}
                data-testid="quit-btn"
              >
                Quit
              </button>
              <button
                type="button"
                className={styles.ghost}
                disabled
                title="not available in this training build"
                data-testid="supervisor-override"
              >
                Supervisor override
                <span className={styles.fn}>not available in this training build</span>
              </button>
            </div>

            {/* Lab simulator shortcuts — same actions as footer TrainingPanel */}
            {isTrainingUiEnabled() && evaluation?.band && (
              <div className={styles.lab} data-testid="lab-sim">
                <span>Lab simulator (training)</span>
                <button type="button" data-testid="lab-sim-below" onClick={() => void labSimulate('below')}>
                  Below
                </button>
                <button
                  type="button"
                  data-testid="lab-sim-within"
                  onClick={() => void labSimulate('within')}
                >
                  Within
                </button>
                <button type="button" data-testid="lab-sim-over" onClick={() => void labSimulate('over')}>
                  Over
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
