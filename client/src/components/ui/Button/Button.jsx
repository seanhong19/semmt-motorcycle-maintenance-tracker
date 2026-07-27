import { Link } from 'react-router-dom';
import styles from './Button.module.css';

/**
 * @param {'primary'|'secondary'|'tertiary'} variant
 * @param {boolean} compact     mobile Dashboard hero size (L9407)
 * @param {boolean} brandLabel  secondary variant with the #2C5F6F label (L8078)
 * @param {string}  to          renders a router <Link> instead of a <button>
 */
export default function Button({
  variant = 'primary',
  compact = false,
  brandLabel = false,
  fullWidth = false,
  to,
  children,
  className = '',
  ...rest
}) {
  const classes = [
    styles.base,
    styles[variant],
    compact && styles.compact,
    brandLabel && styles.brandLabel,
    fullWidth && styles.fullWidth,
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
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  );
}
