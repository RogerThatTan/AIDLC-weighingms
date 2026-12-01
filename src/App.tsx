import { SelectBatchScreen } from './screens/SelectBatchScreen';
import { WeighScreen } from './screens/WeighScreen';
import { ConfirmPrintScreen } from './screens/ConfirmPrintScreen';
import { TrainingPanel } from './components/TrainingPanel';
import { useWeighingStore } from './store/weighingStore';
import styles from './App.module.css';

export function App() {
  const screen = useWeighingStore((s) => s.screen);
  const session = useWeighingStore((s) => s.session);
  const operator = useWeighingStore((s) => s.operator);

  return (
    <div className={styles.page}>
      <header className={styles.mast}>
        <span className={styles.brand}>WeighingMS</span>
        <span className={styles.sub}>Assisted dyestuff weighing station</span>
      </header>

      <div className={styles.device}>
        <div className={styles.screen}>
          <div className={styles.topbar}>
            <span className={styles.brandmark}>
              <span className={styles.n}>WeighingMS</span>
              <span className={styles.s}>STATION 01</span>
            </span>
            <span className={styles.crumb}>
              {session ? (
                <>
                  BATCH <b>{session.batch.batchId}</b> · ORDER <b>{session.batch.order}</b> · MACHINE{' '}
                  <b>{session.batch.machine}</b>
                </>
              ) : (
                <>1 · Select batch</>
              )}
            </span>
            <span className={styles.op}>
              Operator <b>{operator.trim() || '—'}</b>
            </span>
          </div>

          <nav className={styles.tabs} aria-label="Screens">
            <span className={screen === 'select' ? styles.on : undefined}>1 · Select batch</span>
            <span className={screen === 'weigh' ? styles.on : undefined}>2 · Weigh</span>
            <span className={screen === 'done' ? styles.on : undefined}>3 · Confirm &amp; print</span>
          </nav>

          {screen === 'select' && <SelectBatchScreen />}
          {screen === 'weigh' && <WeighScreen />}
          {screen === 'done' && <ConfirmPrintScreen />}

          <TrainingPanel />
        </div>
      </div>
    </div>
  );
}
