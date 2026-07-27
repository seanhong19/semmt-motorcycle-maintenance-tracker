import styles from './Toggle.module.css';

/**
 * @param {boolean} checked
 * @param {function} onChange  receives the next boolean
 */
export default function Toggle({ title, description, checked, onChange, disabled }) {
  return (
    <div className={styles.row}>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {description && <span className={styles.description}>{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        className={`${styles.track} ${checked ? styles.trackOn : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.knob} />
      </button>
    </div>
  );
}
