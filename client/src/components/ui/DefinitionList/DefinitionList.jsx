import styles from './DefinitionList.module.css';

/**
 * @param {Array<{term: string, value: node, mono?: boolean}>} items
 * @param {boolean} single  force one column (mobile detail / profile mobile)
 */
export default function DefinitionList({ items, single = false, className = '' }) {
  return (
    <dl
      className={`${styles.list} ${single ? styles.single : ''} ${className}`}
    >
      {items.map((item) => (
        <div className={styles.pair} key={item.term}>
          <dt className={styles.term}>{item.term}</dt>
          <dd className={`${styles.value} ${item.mono ? styles.mono : ''}`}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
