import { AlertTriangle } from 'lucide-react';
import styles from './ErrorState.module.css';

/**
 * @param {Error|string} error
 * @param {function} [onRetry]
 * @param {boolean} [page]  centred full-page variant instead of inline banner
 */
export default function ErrorState({
  error,
  onRetry,
  title = 'Something went wrong',
  page = false,
}) {
  const message = typeof error === 'string' ? error : (error?.message ?? 'Unknown error');

  return (
    <div className={`${styles.block} ${page ? styles.page : ''}`} role="alert">
      <AlertTriangle size={18} className={styles.icon} aria-hidden="true" />
      <div className={styles.body}>
        <span className={styles.title}>{title}</span>
        <span className={styles.message}>{message}</span>
        {onRetry && (
          <button type="button" className={styles.retry} onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
