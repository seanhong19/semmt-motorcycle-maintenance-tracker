import { STATUS_LABEL } from '../../../lib/maintenance';
import styles from './StatusChip.module.css';

/**
 * @param {'overdue'|'dueSoon'|'ok'} status  as returned by deriveIntervalStatus
 * @param {string} [label]                   defaults to the canonical label
 */
export default function StatusChip({ status, label }) {
  return (
    <span className={`${styles.chip} ${styles[status]}`}>
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.label}>{label ?? STATUS_LABEL[status]}</span>
    </span>
  );
}
