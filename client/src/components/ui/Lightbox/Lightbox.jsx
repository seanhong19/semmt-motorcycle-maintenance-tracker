import { useEffect, useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import styles from './Lightbox.module.css';

/**
 * Image that enlarges in place rather than navigating away.
 *
 * @param {string} src
 * @param {string} alt
 * @param {string} [caption]  shown beside the close button when open
 */
export default function Lightbox({ src, alt, caption }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);

    // Stop the page behind the overlay scrolling while it is open.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into the dialog so Escape and Tab act on it.
    closeRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  function close() {
    setOpen(false);
    // Return focus to where it came from.
    triggerRef.current?.focus();
  }

  if (!src) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        onClick={() => setOpen(true)}
        aria-label={`${alt} — enlarge`}
      >
        <img className={styles.triggerImage} src={src} alt={alt} />
        <span className={styles.triggerHint}>
          <Maximize2 size={11} aria-hidden="true" />
          Tap to enlarge
        </span>
      </button>

      {open && (
        <div
          className={styles.overlay}
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          // Only a click on the scrim itself closes — not one that bubbles up
          // from the image or the frame around it.
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className={styles.frame}>
            <div className={styles.header}>
              <span className={styles.caption}>{caption ?? alt}</span>
              <button
                ref={closeRef}
                type="button"
                className={styles.close}
                onClick={close}
                aria-label="Close image"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <img className={styles.image} src={src} alt={alt} />
          </div>
        </div>
      )}
    </>
  );
}
