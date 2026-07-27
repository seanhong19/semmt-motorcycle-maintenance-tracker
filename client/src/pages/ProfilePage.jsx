import { useState } from 'react';
import { Bell, ChevronRight, Lock, LogOut, MapPin, Pencil } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Avatar from '../components/ui/Avatar/Avatar';
import Button from '../components/ui/Button/Button';
import Card from '../components/ui/Card/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog/ConfirmDialog';
import DefinitionList from '../components/ui/DefinitionList/DefinitionList';
import Divider from '../components/ui/Divider/Divider';
import IconButton from '../components/ui/IconButton/IconButton';
import Spinner from '../components/ui/Spinner/Spinner';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import useAuth from '../hooks/useAuth';
import { formatDate, fullName } from '../lib/format';
import styles from './ProfilePage.module.css';

/*
 * Screen 8 · Profile — reads the live user from AuthContext (GET /api/auth/me).
 *
 * Each account row opens its own panel as a nested route, so a panel is only
 * ever on screen after the matching row is clicked. Log out is the exception:
 * it asks for confirmation first rather than navigating.
 */
export default function ProfilePage() {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === 'mobile';
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const panelOpen = pathname !== '/profile';
  // Below desktop the panel takes over the screen instead of sitting beside.
  if (breakpoint !== 'desktop' && panelOpen) return <Outlet />;

  if (!user) return <Spinner label="Loading profile…" />;

  const accountRows = [
    {
      label: 'Change password',
      icon: Lock,
      onClick: () => navigate('/profile/password'),
      chevron: true,
    },
    {
      label: 'Notification preferences',
      icon: Bell,
      onClick: () => navigate('/profile/notifications'),
      chevron: true,
    },
    // No chevron — it opens a dialog rather than leading somewhere.
    { label: 'Log out', icon: LogOut, onClick: () => setConfirmLogout(true) },
  ];

  return (
    <>
      {/*
        Not `narrow`: the reference shows the profile cards spanning the full
        content column, not a 720px reading measure.
      */}
      <PageContent>
        {isMobile ? (
          <MobileHeader
            title="Profile"
            action={
              <IconButton variant="primary" label="Edit profile" to="/profile/edit">
                <Pencil size={18} aria-hidden="true" />
              </IconButton>
            }
          />
        ) : (
          <PageHeader
            title="Profile"
            subtitle="Manage your account details"
            actions={
              <Button variant="primary" to="/profile/edit">
                Edit profile
              </Button>
            }
          />
        )}

        <Card large>
          <div className={styles.identity}>
            <Avatar user={user} size={isMobile ? 56 : 64} />
            <div className={styles.identityText}>
              <span className={styles.name}>{fullName(user)}</span>
              <span className={styles.handle}>@{user.userName}</span>
              {/* location is nullable in the schema. */}
              {user.location && (
                <span className={styles.location}>
                  <MapPin size={13} aria-hidden="true" />
                  {user.location}
                </span>
              )}
            </div>
            <div className={styles.memberSince}>
              <span className={styles.memberLabel}>Member since</span>
              <span className={styles.memberValue}>
                {formatDate(user.createdAt)}
              </span>
            </div>
          </div>
        </Card>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Personal details</h2>
          <Card large>
            <DefinitionList
              columns={isMobile ? 1 : 2}
              emphasis="normal"
              items={[
                { term: 'First name', value: user.firstName },
                { term: 'Last name', value: user.lastName },
                { term: 'Email', value: user.userEmail },
                { term: 'Contact', value: user.userContact, mono: true },
                {
                  term: 'Birthdate',
                  // @db.Date serialises as an ISO string.
                  value: String(user.userBirthdate).slice(0, 10),
                  mono: true,
                },
                { term: 'Location', value: user.location ?? '—' },
              ]}
            />
          </Card>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Account</h2>
          {/* `tight`: rows are separated by their own dividers, not a card gap. */}
          <Card tight>
            {accountRows.map((row, index) => {
              const Icon = row.icon;
              return (
                <div key={row.label} className={styles.rowGroup}>
                  {index > 0 && <Divider />}
                  <button
                    type="button"
                    className={styles.accountRow}
                    onClick={row.onClick}
                  >
                    <span className={styles.rowLabel}>
                      <Icon size={17} className={styles.rowIcon} aria-hidden="true" />
                      {row.label}
                    </span>
                    {row.chevron && (
                      <ChevronRight
                        size={16}
                        className={styles.chevron}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </div>
              );
            })}
          </Card>
        </section>
      </PageContent>

      {/* Desktop: the panel opens as a right rail beside the page. */}
      <Outlet />

      <ConfirmDialog
        open={confirmLogout}
        icon={LogOut}
        title="Log out?"
        body="You'll need to log in again to see your motorcycles and service history."
        confirmLabel="Log out"
        cancelLabel="Cancel"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          logout();
          navigate('/login', { replace: true });
        }}
      />
    </>
  );
}
