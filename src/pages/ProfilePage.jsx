import { Bell, ChevronRight, Lock, LogOut } from 'lucide-react';
import Avatar from '../components/ui/Avatar/Avatar';
import Button from '../components/ui/Button/Button';
import Card from '../components/ui/Card/Card';
import DefinitionList from '../components/ui/DefinitionList/DefinitionList';
import Divider from '../components/ui/Divider/Divider';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { formatDate, fullName } from '../lib/format';
import { currentUser } from '../mocks/data';
import styles from './ProfilePage.module.css';

/*
 * Screen 8 · Profile (artboards L11652 / L12263 / L12742).
 * Values map to Prisma User: firstName, lastName, userEmail, userContact,
 * userBirthdate, location, userName, createdAt.
 */

const ACCOUNT_ROWS = [
  { label: 'Change password', icon: Lock },
  { label: 'Notification preferences', icon: Bell },
  /*
   * ⚠ "Log out" is drawn identically to the rows above it — same colour, same
   * weight, no danger treatment. The export defines no destructive variant at
   * all (#A6402F is reserved for Overdue status), so it is preserved as drawn.
   * Flagged in the report.
   */
  { label: 'Log out', icon: LogOut },
];

export default function ProfilePage() {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === 'mobile';

  const editAction = <Button variant="secondary" brandLabel>Edit profile</Button>;

  return (
    <PageContent narrow>
      {isMobile ? (
        /*
         * ⚠ The mobile artboard (L12742) has NO edit affordance, unlike desktop
         * and tablet, and no Profile Edit screen was designed. Preserved as
         * drawn — flagged in the report.
         */
        <MobileHeader title="Profile" subtitle="Manage your account details" />
      ) : (
        <PageHeader
          title="Profile"
          subtitle="Manage your account details"
          actions={editAction}
        />
      )}

      <Card large>
        <div className={styles.identity}>
          <Avatar user={currentUser} size={isMobile ? 72 : 88} />
          <div className={styles.identityText}>
            <span className={styles.name}>{fullName(currentUser)}</span>
            <span className={styles.handle}>@{currentUser.userName}</span>
            {/* location is nullable in the schema. */}
            {currentUser.location && (
              <span className={styles.location}>{currentUser.location}</span>
            )}
          </div>
          {!isMobile && (
            <div className={styles.memberSince}>
              <span className={styles.memberLabel}>Member since</span>
              <span className={styles.memberValue}>
                {formatDate(currentUser.createdAt)}
              </span>
            </div>
          )}
        </div>
      </Card>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Personal details</h2>
        <Card large>
          <DefinitionList
            single={isMobile}
            items={[
              { term: 'First name', value: currentUser.firstName },
              { term: 'Last name', value: currentUser.lastName },
              { term: 'Email', value: currentUser.userEmail },
              { term: 'Contact', value: currentUser.userContact, mono: true },
              {
                term: 'Birthdate',
                value: currentUser.userBirthdate,
                mono: true,
              },
              { term: 'Location', value: currentUser.location ?? '—' },
            ]}
          />
        </Card>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Account</h2>
        <Card flush>
          {ACCOUNT_ROWS.map((row, index) => {
            const Icon = row.icon;
            return (
              <div key={row.label} style={{ width: '100%' }}>
                {index > 0 && <Divider />}
                <button type="button" className={styles.accountRow}>
                  <span className={styles.rowLabel}>
                    <Icon size={17} className={styles.rowIcon} aria-hidden="true" />
                    {row.label}
                  </span>
                  <ChevronRight
                    size={16}
                    className={styles.chevron}
                    aria-hidden="true"
                  />
                </button>
              </div>
            );
          })}
        </Card>
      </section>
    </PageContent>
  );
}
