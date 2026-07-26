import styles from './Divider.module.css';

export default function Divider({ className = '' }) {
  return <div className={`${styles.divider} ${className}`} role="presentation" />;
}
