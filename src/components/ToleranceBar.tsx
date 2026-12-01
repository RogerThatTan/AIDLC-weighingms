import type { Evaluation } from '../api/client';
import styles from './ToleranceBar.module.css';

type Props = {
  evaluation: Evaluation;
};

export function ToleranceBar({ evaluation }: Props) {
  const { band, net, resultState } = evaluation;
  const span = Math.max(band.max - band.min, 0.0001);
  const pad = span * 0.6;
  const left = band.min - pad;
  const right = band.max + pad;
  const width = right - left;
  const fillPct = Math.min(100, Math.max(0, ((net - left) / width) * 100));
  const bandLeft = ((band.min - left) / width) * 100;
  const bandWidth = ((band.max - band.min) / width) * 100;
  const targetPct = ((band.target - left) / width) * 100;

  return (
    <div className={styles.block}>
      <div
        className={styles.bar}
        data-zone={resultState}
        role="progressbar"
        aria-valuemin={band.min}
        aria-valuemax={band.max}
        aria-valuenow={net}
        aria-label="Weighing progress"
      >
        <div className={styles.fill} style={{ width: `${fillPct}%` }} />
        <div
          className={styles.band}
          style={{ left: `${bandLeft}%`, width: `${bandWidth}%` }}
        />
        <div className={styles.target} style={{ left: `${targetPct}%` }} />
      </div>
      <div className={styles.caption}>
        <span>
          min {band.min} {band.unit}
        </span>
        <span>
          target {band.target} {band.unit} · max {band.max} {band.unit}
        </span>
        <span>
          {band.max + pad} {band.unit}
        </span>
      </div>
      <div className={styles.status} data-zone={resultState} data-testid="result-state">
        {resultState.replace('_', ' ').toUpperCase()}
        {resultState === 'underweight' &&
          ` — ${evaluation.remaining.toFixed(3)} ${band.unit} remaining`}
        {resultState === 'within_range' && ' — within tolerance'}
        {resultState === 'overweight' &&
          ` — surplus vs max ${evaluation.surplusVsMax.toFixed(3)} ${band.unit}`}
      </div>
    </div>
  );
}
