import styles from './Spinner.module.css';

/** @param {boolean} inline  render just the 15px disc, e.g. inside a button */
export default function Spinner({ label = 'Loading…', inline = false }) {
  if (inline) {
    return <span className={`${styles.spinner} ${styles.inline}`} aria-hidden="true" />;
  }
  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <span className={styles.label}>{label}</span>
    </div>
  );
}
