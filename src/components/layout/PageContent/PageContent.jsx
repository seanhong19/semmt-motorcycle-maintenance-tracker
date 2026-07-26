import styles from './PageContent.module.css';

export default function PageContent({ narrow = false, children, className = '' }) {
  return (
    <div
      className={`${styles.content} ${narrow ? styles.narrow : ''} ${className}`}
    >
      {children}
    </div>
  );
}
