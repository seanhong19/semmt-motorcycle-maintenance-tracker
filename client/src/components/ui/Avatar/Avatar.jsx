import { initials as toInitials } from '../../../lib/format';
import styles from './Avatar.module.css';

/**
 * Sizes used by the export: 34 (sidebar/topbar), 64 (empty-state well),
 * 72 (profile mobile), 76 (register), 88 (profile desktop).
 *
 * @param {object} user  Prisma User — reads profilePicture / firstName / lastName
 */
export default function Avatar({ user, size = 34, className = '' }) {
  const label = toInitials(user?.firstName, user?.lastName);

  return (
    <span
      className={`${styles.avatar} ${className}`}
      style={{
        height: size,
        width: size,
        // The export scales the initials with the circle: ~40% of diameter.
        fontSize: Math.round(size * 0.38),
      }}
    >
      {user?.profilePicture ? (
        <img
          className={styles.image}
          src={user.profilePicture}
          alt=""
          aria-hidden="true"
        />
      ) : (
        label
      )}
    </span>
  );
}
