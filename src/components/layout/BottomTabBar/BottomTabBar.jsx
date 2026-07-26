import { NavLink } from 'react-router-dom';
import { NAV_ITEMS } from '../navItems';
import styles from './BottomTabBar.module.css';

export default function BottomTabBar() {
  return (
    <nav className={styles.bar} aria-label="Main navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `${styles.tab} ${isActive ? styles.active : ''}`
            }
          >
            <Icon size={22} aria-hidden="true" />
            <span className={styles.label}>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
