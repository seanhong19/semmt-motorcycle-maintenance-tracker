import { Link } from 'react-router-dom';
import styles from './Card.module.css';

/**
 * @param {boolean} selected     2px brand border (History row, bike card)
 * @param {boolean} large        6px radius + 24px padding
 * @param {boolean} flush        Profile section padding
 * @param {string}  to           renders as a router <Link>
 * @param {string}  as           override the element ('li', 'section', ...)
 */
export default function Card({
  selected = false,
  large = false,
  flush = false,
  tight = false,
  to,
  as: Element = 'div',
  children,
  className = '',
  ...rest
}) {
  const classes = [
    styles.card,
    selected && styles.selected,
    large && styles.large,
    flush && styles.flush,
    tight && styles.tight,
    (to || rest.onClick) && styles.interactive,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (to) {
    const link = (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
    /*
     * Keep the wrapper element when one was asked for. Returning the bare
     * <Link> put anchors directly inside a <ul>, which is invalid markup and
     * costs the list its item semantics for screen readers.
     */
    return Element === 'div' ? link : <Element className={styles.wrapper}>{link}</Element>;
  }

  return (
    <Element className={classes} {...rest}>
      {children}
    </Element>
  );
}
