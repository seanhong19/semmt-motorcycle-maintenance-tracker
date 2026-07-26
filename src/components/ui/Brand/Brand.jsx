import { Wrench } from 'lucide-react';
import styles from './Brand.module.css';

/** @param {boolean} showSub  hide the "MAINTENANCE TRACKER" line (tablet top bar) */
export default function Brand({ showSub = true }) {
  return (
    <div className={styles.brand}>
      <span className={styles.badge}>
        <Wrench size={18} aria-hidden="true" />
      </span>
      <span className={styles.text}>
        <span className={styles.name}>SEMMT</span>
        {showSub && <span className={styles.sub}>MAINTENANCE TRACKER</span>}
      </span>
    </div>
  );
}
