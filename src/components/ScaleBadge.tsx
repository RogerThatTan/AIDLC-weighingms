import styles from './ScaleBadge.module.css';

type Props = {
  label: string | null;
  scaleClass: string | null;
};

export function ScaleBadge({ label, scaleClass }: Props) {
  return (
    <div className={styles.badge} data-testid="scale-badge">
      <span className={styles.k}>Scale selected</span>
      <span className={styles.v}>{label ?? '—'}</span>
      <span className={styles.auto}>
        automatic{scaleClass ? ` · ${scaleClass}` : ''}
      </span>
    </div>
  );
}
