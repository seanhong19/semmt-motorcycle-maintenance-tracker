import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button/Button';
import ErrorState from '../../components/ui/ErrorState/ErrorState';
import { TextField } from '../../components/ui/Field/Field';
import Drawer from '../../components/layout/Drawer/Drawer';
import MobileAppBar from '../../components/layout/MobileAppBar/MobileAppBar';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import api from '../../lib/api';
import styles from '../EditPanel.module.css';

/*
 * PATCH /api/auth/me/password — authenticated change, requires the current
 * password. This is NOT a forgot-password reset: that needs an emailed token
 * and a mail provider, neither of which exists. See the report.
 */
export default function ChangePasswordPanel() {
  const navigate = useNavigate();
  // Below desktop the panel takes over the screen rather than squeezing
  // into a rail beside the content.
  const isMobile = useBreakpoint() !== 'desktop';

  const [form, setForm] = useState({
    currentPassword: '', newPassword: '', confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const close = () => navigate('/profile');
  const set = (key) => (event) => {
    setForm((f) => ({ ...f, [key]: event.target.value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate() {
    const next = {};
    if (!form.currentPassword) next.currentPassword = 'Required';
    if (!form.newPassword) next.newPassword = 'Required';
    else if (form.newPassword.length < 8) next.newPassword = 'At least 8 characters';
    if (form.confirmPassword !== form.newPassword) {
      next.confirmPassword = 'Passwords do not match';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaveError(null);
    if (!validate()) return;

    setSaving(true);
    try {
      await api.patch('/auth/me/password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setDone(true);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }

  const body = (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {saveError && <ErrorState error={saveError} title="Could not change password" />}
      {done && <p className={styles.success}>Password updated.</p>}

      <TextField
        label="Current password" type="password" autoComplete="current-password"
        value={form.currentPassword} onChange={set('currentPassword')}
        error={errors.currentPassword}
      />
      <TextField
        label="New password" type="password" autoComplete="new-password"
        placeholder="At least 8 characters"
        value={form.newPassword} onChange={set('newPassword')}
        error={errors.newPassword}
      />
      <TextField
        label="Confirm new password" type="password" autoComplete="new-password"
        value={form.confirmPassword} onChange={set('confirmPassword')}
        error={errors.confirmPassword}
      />

      <div className={styles.actions}>
        <Button variant="secondary" type="button" onClick={close}>
          {done ? 'Done' : 'Cancel'}
        </Button>
        <Button variant="primary" type="submit" disabled={saving}>
          {saving ? 'Updating…' : 'Update password'}
        </Button>
      </div>
    </form>
  );

  if (isMobile) {
    return (
      <div className={styles.mobilePage}>
        <MobileAppBar title="Change password" backTo="/profile" />
        <div className={styles.mobileBody}>
          <Drawer title="Change password" fullScreen>
            {body}
          </Drawer>
        </div>
      </div>
    );
  }

  return (
    <Drawer title="Change password" onClose={close}>
      {body}
    </Drawer>
  );
}
