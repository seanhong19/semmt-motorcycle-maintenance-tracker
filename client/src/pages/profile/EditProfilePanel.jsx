import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AvatarPicker from '../../components/ui/AvatarPicker/AvatarPicker';
import Button from '../../components/ui/Button/Button';
import ErrorState from '../../components/ui/ErrorState/ErrorState';
import { PhoneField, TextField } from '../../components/ui/Field/Field';
import Drawer from '../../components/layout/Drawer/Drawer';
import MobileAppBar from '../../components/layout/MobileAppBar/MobileAppBar';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import useAuth from '../../hooks/useAuth';
import api from '../../lib/api';
import { COUNTRIES, splitPhone } from '../../lib/countries';
import styles from '../EditPanel.module.css';

/*
 * PATCH /api/auth/me.
 *
 * Email is intentionally read-only here: it is the login identifier and is
 * @unique, so changing it needs a verification flow that does not exist yet.
 * Password has its own panel.
 */
export default function EditProfilePanel() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  // Below desktop the panel takes over the screen rather than squeezing
  // into a rail beside the content.
  const isMobile = useBreakpoint() !== 'desktop';

  // Stored contact is one string ("+60 12-345 6789"); split it across the
  // dial-code picker and the number input.
  const initialPhone = splitPhone(user?.userContact);

  const [form, setForm] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    userName: user?.userName ?? '',
    contactNumber: initialPhone.number,
    location: user?.location ?? '',
  });
  const [dial, setDial] = useState(initialPhone.dial);
  /*
   * Held separately from `form` because it is not a text input, and compared
   * against the original on save so an untouched photo is not re-sent — the
   * data URI is ~25 KB and would ride along with every name change.
   */
  const initialPhoto = user?.profilePicture ?? null;
  const [photo, setPhoto] = useState(initialPhoto);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  const close = () => navigate('/profile');
  const set = (key) => (event) => {
    setForm((f) => ({ ...f, [key]: event.target.value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate() {
    const next = {};
    if (!form.firstName.trim()) next.firstName = 'Required';
    if (!form.lastName.trim()) next.lastName = 'Required';
    if (!form.userName.trim()) next.userName = 'Required';
    if (!form.contactNumber.trim()) next.contactNumber = 'Required';
    else if (!/\d/.test(form.contactNumber)) next.contactNumber = 'Enter a phone number';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaveError(null);
    if (!validate()) return;

    setSaving(true);
    try {
      const updated = await api.patch('/auth/me', {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        userName: form.userName.trim(),
        userContact: `${dial} ${form.contactNumber.trim()}`,
        location: form.location.trim() || null,
        // Omitted entirely when unchanged; the server reads `undefined` as
        // "leave it alone" and `null` as "clear it".
        ...(photo !== initialPhoto ? { profilePicture: photo } : {}),
      });
      setUser(updated);
      close();
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }

  const body = (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {saveError && <ErrorState error={saveError} title="Could not save profile" />}

      <AvatarPicker
        value={photo}
        onChange={setPhoto}
        hint="Shown on your profile and in the sidebar."
      />

      <TextField
        label="First name" value={form.firstName}
        onChange={set('firstName')} error={errors.firstName}
      />
      <TextField
        label="Last name" value={form.lastName}
        onChange={set('lastName')} error={errors.lastName}
      />
      <TextField
        label="Username" value={form.userName}
        onChange={set('userName')} error={errors.userName}
      />
      <PhoneField
        label="Contact"
        countries={COUNTRIES}
        dial={dial}
        onDialChange={setDial}
        placeholder="12-345 6789"
        value={form.contactNumber}
        onChange={set('contactNumber')}
        error={errors.contactNumber}
      />
      <TextField
        label="Location" placeholder="Selangor, Malaysia"
        value={form.location} onChange={set('location')}
      />

      <TextField label="Email" value={user?.userEmail ?? ''} readOnly disabled />
      <p className={styles.hint}>
        Email is your login and cannot be changed here.
      </p>

      <div className={styles.actions}>
        <Button variant="secondary" type="button" onClick={close}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </form>
  );

  if (isMobile) {
    return (
      <div className={styles.mobilePage}>
        <MobileAppBar title="Edit profile" backTo="/profile" />
        <div className={styles.mobileBody}>
          <Drawer title="Edit profile" fullScreen>
            {body}
          </Drawer>
        </div>
      </div>
    );
  }

  return (
    <Drawer title="Edit profile" onClose={close}>
      {body}
    </Drawer>
  );
}
