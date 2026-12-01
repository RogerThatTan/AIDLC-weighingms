import { useState } from 'react';
import { api, isTrainingUiEnabled } from '../api/client';
import { useWeighingStore } from '../store/weighingStore';
import styles from './TrainingPanel.module.css';

/**
 * Training-only controls (simulator + FR-20 fault injection).
 * Rendered at the bottom of the HMI when DEV or VITE_TRAINING=true.
 */
export function TrainingPanel() {
  const evaluation = useWeighingStore((s) => s.evaluation);
  const screen = useWeighingStore((s) => s.screen);
  const labSimulate = useWeighingStore((s) => s.labSimulate);
  const pollEvaluation = useWeighingStore((s) => s.pollEvaluation);
  const [note, setNote] = useState<string | null>(null);

  if (!isTrainingUiEnabled()) return null;

  const scaleId = evaluation?.scaleId ?? 'precision';

  async function inject(
    label: string,
    fn: () => Promise<unknown>,
  ): Promise<void> {
    try {
      await fn();
      setNote(`${label} OK`);
      if (screen === 'weigh') await pollEvaluation();
    } catch (err) {
      setNote(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <aside className={styles.panel} data-testid="training-panel" aria-label="Training controls">
      <div className={styles.title}>
        Training controls <span className={styles.hint}>(DEV / VITE_TRAINING)</span>
      </div>

      <div className={styles.row}>
        <span className={styles.label}>Weight simulator</span>
        <span className={styles.where}>Also mirrored on Weigh screen · Lab simulator</span>
        <button
          type="button"
          data-testid="train-sim-below"
          disabled={screen !== 'weigh' || !evaluation?.band}
          onClick={() => void labSimulate('below')}
        >
          Below
        </button>
        <button
          type="button"
          data-testid="train-sim-within"
          disabled={screen !== 'weigh' || !evaluation?.band}
          onClick={() => void labSimulate('within')}
        >
          Within
        </button>
        <button
          type="button"
          data-testid="train-sim-over"
          disabled={screen !== 'weigh' || !evaluation?.band}
          onClick={() => void labSimulate('over')}
        >
          Over
        </button>
      </div>

      <div className={styles.row}>
        <span className={styles.label}>Fault injection</span>
        <span className={styles.where}>Scale / printer / scanner training-status APIs</span>
        <button
          type="button"
          data-testid="train-scale-fault"
          onClick={() =>
            void inject('Scale FAULT', () => api.setScaleTrainingStatus(scaleId, 'FAULT'))
          }
        >
          Scale FAULT
        </button>
        <button
          type="button"
          data-testid="train-scale-ready"
          onClick={() =>
            void inject('Scale READY', () => api.setScaleTrainingStatus(scaleId, 'READY'))
          }
        >
          Scale READY
        </button>
        <button
          type="button"
          data-testid="train-printer-fault"
          onClick={() =>
            void inject('Printer FAULT', () => api.setPrinterTrainingStatus('FAULT'))
          }
        >
          Printer FAULT
        </button>
        <button
          type="button"
          data-testid="train-printer-ready"
          onClick={() =>
            void inject('Printer READY', () => api.setPrinterTrainingStatus('READY'))
          }
        >
          Printer READY
        </button>
        <button
          type="button"
          data-testid="train-scanner-fault"
          onClick={() =>
            void inject('Scanner FAULT', () => api.setScannerTrainingStatus('FAULT'))
          }
        >
          Scanner FAULT
        </button>
        <button
          type="button"
          data-testid="train-scanner-ready"
          onClick={() =>
            void inject('Scanner READY', () => api.setScannerTrainingStatus('READY'))
          }
        >
          Scanner READY
        </button>
      </div>

      <p className={styles.orgatex}>
        OrgaTEX write-back fault: select batch <code>B-FAIL-WRITEBACK</code> on S1 (seed flag), or
        set API env <code>ORGATEX_FORCE_WRITEBACK_FAILURE=true</code>.
      </p>
      {note && <p className={styles.note}>{note}</p>}
    </aside>
  );
}
