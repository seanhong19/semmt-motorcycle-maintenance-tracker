import { Menu } from 'lucide-react';
import Avatar from '../../ui/Avatar/Avatar';
import Brand from '../../ui/Brand/Brand';
import IconButton from '../../ui/IconButton/IconButton';
import styles from './TabletTopBar.module.css';

export default function TabletTopBar({ user, onOpenNav }) {
  return (
    <header className={styles.topBar}>
      <div className={styles.left}>
        <IconButton variant="bare" label="Open navigation" onClick={onOpenNav}>
          <Menu size={22} aria-hidden="true" />
        </IconButton>
        <Brand />
      </div>
      <Avatar user={user} size={34} />
    </header>
  );
}
