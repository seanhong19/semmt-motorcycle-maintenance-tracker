import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button/Button';
import Divider from '../../components/ui/Divider/Divider';
import ErrorState from '../../components/ui/ErrorState/ErrorState';
import Toggle from '../../components/ui/Toggle/Toggle';
import Drawer from '../../components/layout/Drawer/Drawer';
import MobileAppBar from '../../components/layout/MobileAppBar/MobileAppBar';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import useAuth from '../../hooks/useAuth';
import api from '../../lib/api';
import styles from '../EditPanel.module.css';

/*
 * PATCH /api/auth/me/notifications.
 *
 * These three booleans were added to the Prisma User model for this feature —
 * the original schema had no notification fields and the design never drew this
 * screen, so both the toggles and the columns are new. See the report.
 *
 * The preferences are STORED but nothing sends notifications yet; there is no
 * mail/push provider wired up.
 */
const PREFS = [
  {
    key: 'notifyEmail',
    title: 'Email notifications',
    description: 'Receive maintenance updates by email.',
  },
  {
    key: 'notifyServiceDue',
    title: 'Due soon reminders',
    description: 'Tell me when a service item is approaching its interval.',
  },
  {
    key: 'notifyServiceOverdue',
    title: 'Overdue alerts',
    description: 'Tell me when a service item has passed its interval.',
  },
];

export default function NotificationPrefsPanel() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  // Below desktop the panel takes over the screen rather than squeezing
  // into a rail beside the content.
  const isMobile = useBreakpoint() !== 'desktop';

  const [values, setValues] = useState(() =>
    Object.fromEntries(PREFS.map((p) => [p.key, user?.[p.key] ?? true])),
  );
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const close = () => navigate('/profile');

  async function onSave() {
    setSaveError(null);
    setSaving(true);
    try {
      const updated = await api.patch('/auth/me/notifications', values);
      setUser(updated);
      setDone(true);
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }

  const body = (
    <div className={styles.form}>
      {saveError && <ErrorState error={saveError} title="Could not save preferences" />}
      {done && <p className={styles.success}>Preferences saved.</p>}

      {PREFS.map((pref, index) => (
        <div key={pref.key} className={styles.rowGroup}>
          {index > 0 && <Divider />}
          <Toggle
            title={pref.title}
            description={pref.description}
            checked={values[pref.key]}
            onChange={(next) => {
              setValues((v) => ({ ...v, [pref.key]: next }));
              setDone(false);
            }}
          />
        </div>
      ))}

      <p className={styles.hint}>
        Preferences are saved to your account. Delivery is not wired up yet —
        no emails or push notifications are sent.
      </p>

      <div className={styles.actions}>
        <Button variant="secondary" type="button" onClick={close}>
          {done ? 'Done' : 'Cancel'}
        </Button>
        <Button variant="primary" type="button" onClick={onSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save preferences'}
        </Button>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <div className={styles.mobilePage}>
        <MobileAppBar title="Notifications" backTo="/profile" />
        <div className={styles.mobileBody}>
          <Drawer title="Notification preferences" fullScreen>
            {body}
          </Drawer>
        </div>
      </div>
    );
  }

  return (
    <Drawer title="Notification preferences" onClose={close}>
      {body}
    </Drawer>
  );
}
