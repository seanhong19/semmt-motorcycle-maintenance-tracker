import { Link } from 'react-router-dom';
import styles from './IconButton.module.css';

/**
 * @param {'primary'|'secondary'|'ghost'|'tint'|'bare'} variant
 * @param {string} label  required — the export drew icon-only controls with no
 *                        accessible name at all, so callers must supply one.
 */
export default function IconButton({
  variant = 'primary',
  label,
  to,
  children,
  className = '',
  ...rest
}) {
  const classes = [styles.base, styles[variant], className]
    .filter(Boolean)
    .join(' ');

  if (to) {
    return (
      <Link to={to} className={classes} aria-label={label} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} aria-label={label} {...rest}>
      {children}
    </button>
  );
}
