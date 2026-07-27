import styles from './PageContent.module.css';

/**
 * @param {boolean} narrow  constrain to a reading measure (forms, detail views)
 * @param {boolean} center  centre that capped column instead of hugging the left
 * @param {boolean} fill    stop this container scrolling so a child can scroll
 *                          independently (History's visit list)
 */
export default function PageContent({
  narrow = false,
  center = false,
  fill = false,
  children,
  className = '',
}) {
  return (
    <div
      className={[
        styles.content,
        narrow && styles.narrow,
        center && styles.center,
        fill && styles.fill,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}
