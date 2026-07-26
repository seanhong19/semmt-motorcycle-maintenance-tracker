import { useEffect } from 'react';
import Sidebar from '../Sidebar/Sidebar';
import styles from './NavDrawer.module.css';

/**
 * Slide-in wrapper around the desktop Sidebar, for the tablet tier.
 * Closes on scrim click, on Escape, and on any nav click.
 */
export default function NavDrawer({ open, user, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className={styles.overlay}>
      <button
        type="button"
        className={styles.scrim}
        onClick={onClose}
        aria-label="Close navigation"
      />
      <div className={styles.panel}>
        <Sidebar user={user} onNavigate={onClose} />
      </div>
    </div>
  );
}
