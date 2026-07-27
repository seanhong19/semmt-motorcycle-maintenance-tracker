import { Link } from 'react-router-dom';
import styles from './SegmentedControl.module.css';

/**
 * @param {Array<{label: string, to: string}>} segments
 * @param {string} activeTo  which segment's `to` is currently active
 */
export default function SegmentedControl({ segments, activeTo }) {
  return (
    <div className={styles.track}>
      {segments.map((segment) => (
        <Link
          key={segment.to}
          to={segment.to}
          className={`${styles.segment} ${
            segment.to === activeTo ? styles.active : ''
          }`}
          aria-current={segment.to === activeTo ? 'page' : undefined}
        >
          {segment.label}
        </Link>
      ))}
    </div>
  );
}
