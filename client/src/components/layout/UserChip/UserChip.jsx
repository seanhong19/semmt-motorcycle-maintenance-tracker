import Avatar from '../../ui/Avatar/Avatar';
import { fullName } from '../../../lib/format';
import styles from './UserChip.module.css';

/** @param {object} user  Prisma User — firstName, lastName, userEmail */
export default function UserChip({ user }) {
  return (
    <div className={styles.chip}>
      <Avatar user={user} size={34} />
      <span className={styles.text}>
        <span className={styles.name}>{fullName(user)}</span>
        <span className={styles.email}>{user?.userEmail}</span>
      </span>
    </div>
  );
}
