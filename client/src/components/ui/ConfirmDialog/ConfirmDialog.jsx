import { useEffect, useRef } from 'react';
import Button from '../Button/Button';
import styles from './ConfirmDialog.module.css';

/**
 * Modal confirmation. Renders nothing when `open` is false.
 *
 * @param {boolean}  open
 * @param {string}   title
 * @param {string}   body
 * @param {string}   [confirmLabel='Confirm']
 * @param {string}   [cancelLabel='Cancel']
 * @param {boolean}  [destructive]  red confirm button
 * @param {React.ComponentType} [icon]  lucide icon for the well
 * @param {function} onConfirm
 * @param {function} onCancel
 */
export default function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  icon: Icon,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus Cancel, not Confirm — an accidental Enter should not act.
    cancelRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className={styles.overlay}
      // Only a click on the scrim itself dismisses.
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
      >
        {Icon && (
          <span
            className={`${styles.iconWell} ${destructive ? styles.iconWellDestructive : ''}`}
          >
            <Icon size={20} aria-hidden="true" />
          </span>
        )}

        <p className={styles.title}>{title}</p>
        {body && <p className={styles.body}>{body}</p>}

        <div className={styles.actions}>
          <Button
            ref={cancelRef}
            variant="secondary"
            type="button"
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            variant="primary"
            type="button"
            className={destructive ? styles.destructive : undefined}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
