import type { Evaluation } from '../api/client';
import styles from './ComponentRail.module.css';

type Props = {
  progress: Evaluation['progress'] | null;
  shade: string;
  batchId: string;
};

export function ComponentRail({ progress, shade, batchId }: Props) {
  const rows = [
    ...(progress?.completed ?? []),
    ...(progress?.current ? [progress.current] : []),
    ...(progress?.outstanding ?? []),
  ].sort((a, b) => a.order - b.order);

  const done = progress?.completed.length ?? 0;
  const total = rows.length;

  return (
    <aside className={styles.rail} aria-label="Component progress">
      <div className={styles.head}>
        <span className={styles.title}>Recipe · {shade}</span>
        <span className={styles.batch}>{batchId}</span>
        <span className={styles.meta}>
          {done} of {total} components weighed
        </span>
      </div>
      <ul className={styles.list}>
        {rows.map((c) => (
          <li key={c.id} className={styles[c.progress]} data-progress={c.progress}>
            <span className={styles.order}>{c.order}</span>
            <span className={styles.name}>{c.name}</span>
            <span className={styles.state}>{c.progress.replace('_', ' ')}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
