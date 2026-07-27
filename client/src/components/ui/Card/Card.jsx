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
    (to || rest.onClick) && styles.interactive,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <Element className={classes} {...rest}>
      {children}
    </Element>
  );
}
