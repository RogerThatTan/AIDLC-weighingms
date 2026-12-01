import { useWeighingStore } from '../store/weighingStore';
import styles from './ConfirmPrintScreen.module.css';

export function ConfirmPrintScreen() {
  const {
    session,
    summaryLines,
    orgatexConfirmed,
    orgatexMessage,
    ticketPreview,
    ticketId,
    error,
    loading,
    printTicket,
    retryWriteback,
    resetToSelect,
  } = useWeighingStore();

  if (!session) return null;

  const lines = summaryLines ?? [];
  const wb = session.writeBackStatus;
  const printStatus = session.printStatus;

  return (
    <div className={styles.done} data-testid="confirm-print-screen">
      {error && (
        <div className={styles.error} role="alert" data-testid="error-banner">
          {error}
        </div>
      )}

      <div className={styles.msg}>
        <span className={styles.h}>Batch {session.batch.batchId} weighed</span>
        <div className={styles.summary}>
          <div className={styles.r}>
            <span className={styles.k}>Components weighed</span>
            <span className={styles.v}>{lines.length} of {session.components.length}</span>
          </div>
          <div className={styles.r}>
            <span className={styles.k}>All within tolerance</span>
            <span className={styles.vGood}>
              {lines.every((l) => l.weighingResult === 'within_range') ? 'YES' : 'NO'}
            </span>
          </div>
          <div className={styles.r}>
            <span className={styles.k}>Operator</span>
            <span className={styles.v}>{session.operator}</span>
          </div>
          <div className={styles.r}>
            <span className={styles.k}>Written to OrgaTEX</span>
            <span
              className={orgatexConfirmed ? styles.vGood : styles.vBad}
              data-testid="orgatex-status"
            >
              {orgatexConfirmed
                ? orgatexMessage ?? 'CONFIRMED'
                : wb === 'failed'
                  ? 'FAILED — retry write-back'
                  : wb.toUpperCase()}
            </span>
          </div>
          <div className={styles.r}>
            <span className={styles.k}>Print status</span>
            <span className={styles.v}>{printStatus}</span>
          </div>
        </div>

        {lines.length > 0 && (
          <table className={styles.lines} data-testid="summary-table">
            <thead>
              <tr>
                <th>Component</th>
                <th>Required</th>
                <th>Actual</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={String(l.componentId)}>
                  <td>
                    {String(l.name)} ({String(l.code)})
                  </td>
                  <td className={styles.mono}>
                    {String(l.target)} {String(l.unit)}
                    <span className={styles.band}>
                      [{String(l.min)}–{String(l.max)}]
                    </span>
                  </td>
                  <td className={styles.mono}>
                    {String(l.actual)} {String(l.unit)}
                  </td>
                  <td>{String(l.weighingResult)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className={styles.actions}>
          {!orgatexConfirmed && (
            <button
              type="button"
              className={styles.key}
              disabled={loading}
              onClick={() => void retryWriteback()}
              data-testid="retry-writeback"
            >
              Retry write-back
            </button>
          )}
          <button
            type="button"
            className={styles.ok}
            disabled={loading || !orgatexConfirmed}
            onClick={() => void printTicket()}
            data-testid="print-ticket"
          >
            Print ticket
          </button>
          <button type="button" className={styles.key} onClick={() => resetToSelect()}>
            Next batch
          </button>
        </div>
        {!orgatexConfirmed && (
          <p className={styles.hint}>Print stays disabled until OrgaTEX write-back succeeds.</p>
        )}
      </div>

      <div className={styles.ticketPane}>
        <div className={styles.ticket} data-testid="ticket-preview">
          {ticketPreview ? (
            <>
              <div className={styles.ticketTitle}>{ticketPreview.title}</div>
              <hr />
              {ticketPreview.lines.map((line) => (
                <div key={line} className={styles.ticketLine}>
                  {line}
                </div>
              ))}
              <hr />
              <div className={styles.mono}>ID {ticketId}</div>
              <div className={styles.mono}>BARCODE {ticketPreview.barcode}</div>
            </>
          ) : (
            <div className={styles.ticketEmpty}>Ticket preview appears after successful print.</div>
          )}
        </div>
      </div>
    </div>
  );
}
