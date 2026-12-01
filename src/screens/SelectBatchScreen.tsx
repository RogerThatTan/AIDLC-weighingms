import { useEffect } from 'react';
import { useWeighingStore } from '../store/weighingStore';
import styles from './SelectBatchScreen.module.css';

export function SelectBatchScreen() {
  const {
    batches,
    selectedBatchId,
    operator,
    loading,
    error,
    loadBatches,
    selectBatch,
    setOperator,
    startWeighing,
  } = useWeighingStore();

  useEffect(() => {
    void loadBatches();
  }, [loadBatches]);

  return (
    <div className={styles.queue} data-testid="select-batch-screen">
      <div className={styles.prompt}>
        <div className={styles.big}>Select a batch to begin</div>
        <div className={styles.sm}>
          Queue loaded from OrgaTEX Dummy via <code>GET /api/batches</code>. Enter operator, then
          start weighing.
        </div>
      </div>

      <label className={styles.operator}>
        <span>Operator</span>
        <input
          value={operator}
          onChange={(e) => setOperator(e.target.value)}
          placeholder="e.g. R. Karim"
          autoComplete="off"
          data-testid="operator-input"
        />
      </label>

      {error && (
        <div className={styles.error} role="alert" data-testid="error-banner">
          {error}
        </div>
      )}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Batch</th>
              <th>Order</th>
              <th>Machine</th>
              <th>Fabric / lot</th>
              <th>Shade</th>
              <th>Comp.</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => (
              <tr
                key={b.id}
                className={selectedBatchId === b.id ? styles.sel : undefined}
                onClick={() => selectBatch(b.id)}
                data-testid={`batch-row-${b.id}`}
              >
                <td className={styles.mono}>{b.id}</td>
                <td className={styles.mono}>{b.order}</td>
                <td className={styles.mono}>{b.machine}</td>
                <td>
                  {b.fabric} · {b.lotWeightKg} kg
                </td>
                <td>{b.shade}</td>
                <td className={styles.mono}>{b.componentCount}</td>
                <td>
                  <span className={styles.tag}>{b.status}</span>
                </td>
              </tr>
            ))}
            {!loading && batches.length === 0 && (
              <tr>
                <td colSpan={7}>No batches returned from API</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.primary}
          disabled={loading || !selectedBatchId}
          onClick={() => void startWeighing()}
          data-testid="start-weighing"
        >
          Start weighing
        </button>
      </div>
    </div>
  );
}
