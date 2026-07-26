import Brand from '../../ui/Brand/Brand';
import NavItem from '../NavItem/NavItem';
import UserChip from '../UserChip/UserChip';
import { NAV_ITEMS } from '../navItems';
import styles from './Sidebar.module.css';

/**
 * @param {object} user          Prisma User for the footer chip
 * @param {function} onNavigate  passed through to NavItem (tablet drawer close)
 */
export default function Sidebar({ user, onNavigate }) {
  return (
    <nav className={styles.sidebar} aria-label="Main navigation">
      <Brand />

      <div className={styles.navList}>
        {NAV_ITEMS.map((item) => (
          <NavItem key={item.to} item={item} onNavigate={onNavigate} />
        ))}
      </div>

      <div className={styles.spacer} />

      <div className={styles.footer}>
        <UserChip user={user} />
      </div>
    </nav>
  );
}
