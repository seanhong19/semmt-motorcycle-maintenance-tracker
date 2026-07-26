import styles from './EmptyState.module.css';

/**
 * @param {React.ComponentType} icon  a lucide-react icon component
 * @param {string} title
 * @param {string} body
 * @param {node}   action             usually a primary <Button>
 */
export default function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className={styles.root}>
      {Icon && (
        <span className={styles.iconWell}>
          <Icon size={28} aria-hidden="true" />
        </span>
      )}
      <p className={styles.title}>{title}</p>
      {body && <p className={styles.body}>{body}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
