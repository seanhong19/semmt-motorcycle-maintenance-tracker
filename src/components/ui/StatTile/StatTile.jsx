import styles from './StatTile.module.css';

/**
 * @param {'overdue'|'dueSoon'|'ok'} status
 * @param {number} count
 * @param {string} label
 */
export default function StatTile({ status, count, label }) {
  return (
    <div className={styles.tile}>
      <span className={`${styles.dot} ${styles[status]}`} aria-hidden="true" />
      <span className={styles.count}>{count}</span>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
