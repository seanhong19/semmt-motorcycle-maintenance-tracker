import { NavLink } from 'react-router-dom';
import styles from './NavItem.module.css';

/**
 * @param {{to: string, label: string, icon: React.ComponentType}} item
 * @param {function} onNavigate  lets the tablet drawer close itself on click
 */
export default function NavItem({ item, onNavigate }) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      className={({ isActive }) =>
        `${styles.item} ${isActive ? styles.active : ''}`
      }
    >
      <Icon size={18} aria-hidden="true" />
      <span className={styles.label}>{item.label}</span>
    </NavLink>
  );
}
