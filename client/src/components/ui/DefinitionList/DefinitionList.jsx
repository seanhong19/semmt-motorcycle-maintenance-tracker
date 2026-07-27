import styles from './DefinitionList.module.css';

/**
 * @param {Array<{term: string, value: node, mono?: boolean}>} items
 * @param {number} columns  1 or 2. The Profile reference lays personal details
 *                          out in exactly TWO columns; an earlier pass used
 *                          `auto-fit, minmax(160px, 1fr)`, which produced three
 *                          at the 720px content width.
 * @param {'strong'|'normal'} emphasis  value weight. The History detail pane
 *                          uses `strong` (15px/600); the Profile reference
 *                          shows lighter 14px/400 values.
 */
export default function DefinitionList({
  items,
  columns = 2,
  emphasis = 'strong',
  className = '',
}) {
  return (
    <dl
      className={[
        styles.list,
        columns === 1 ? styles.oneCol : styles.twoCol,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {items.map((item) => (
        <div className={styles.pair} key={item.term}>
          <dt className={styles.term}>{item.term}</dt>
          <dd
            className={[
              styles.value,
              emphasis === 'normal' && styles.valueNormal,
              item.mono && styles.mono,
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
