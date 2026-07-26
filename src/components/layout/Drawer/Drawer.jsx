import { X } from 'lucide-react';
import IconButton from '../../ui/IconButton/IconButton';
import styles from './Drawer.module.css';

/**
 * Desktop/tablet: 400px right rail. Mobile: full-screen panel.
 *
 * @param {boolean} fullScreen  set by the page from useBreakpoint
 * @param {function} onClose    close affordance (rail only; mobile uses the app bar)
 */
export default function Drawer({ title, fullScreen = false, onClose, children }) {
  return (
    <aside
      className={`${styles.drawer} ${fullScreen ? styles.fullScreen : ''}`}
      aria-label={title}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        {onClose && (
          <IconButton variant="bare" label="Close panel" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </IconButton>
        )}
      </div>
      {children}
    </aside>
  );
}
