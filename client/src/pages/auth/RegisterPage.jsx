import { useRef, useState } from 'react';
import { Camera, Eye, EyeOff, Upload } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Brand from '../../components/ui/Brand/Brand';
import Button from '../../components/ui/Button/Button';
import ErrorState from '../../components/ui/ErrorState/ErrorState';
import SegmentedControl from '../../components/ui/SegmentedControl/SegmentedControl';
import {
  PhoneField,
  SelectField,
  TextField,
} from '../../components/ui/Field/Field';
import useAuth from '../../hooks/useAuth';
import fileToResizedDataUrl from '../../lib/image';
import {
  COUNTRIES,
  DEFAULT_COUNTRY,
  DEFAULT_DIAL,
  STATES_BY_COUNTRY,
  dialFor,
} from '../../lib/countries';
import styles from './AuthLayout.module.css';

/*
 * Screen 1b · Register — POST /api/auth/register.
 *
 * Field names map onto the Prisma User model. State + Country are two controls
 * but ONE column: they are joined into `location` ("Selangor, Malaysia"), which
 * is the shape the Profile screen already renders. No schema change needed.
 */
const BLANK = {
  userName: '', firstName: '', lastName: '', userEmail: '',
  contactNumber: '', password: '', confirmPassword: '',
  userBirthdate: '', state: '', country: DEFAULT_COUNTRY,
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const photoInputRef = useRef(null);

  const [form, setForm] = useState(BLANK);
  const [dial, setDial] = useState(DEFAULT_DIAL);
  const [photo, setPhoto] = useState(null); // resized data URI
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Sub-national lists only exist for Malaysia; elsewhere State is free text.
  const stateOptions = STATES_BY_COUNTRY[form.country] ?? null;

  const set = (key) => (event) => {
    setForm((f) => ({ ...f, [key]: event.target.value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function onCountryChange(event) {
    const country = event.target.value;
    setForm((f) => ({
      ...f,
      country,
      // The previous state belongs to the previous country — clear it.
      state: '',
    }));
    // Keep the dial code in step with the chosen country.
    setDial(dialFor(country));
    setErrors((e) => ({ ...e, country: undefined, state: undefined }));
  }

  async function onPhotoPicked(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setPhoto(await fileToResizedDataUrl(file));
      setErrors((e) => ({ ...e, photo: undefined }));
    } catch (err) {
      setErrors((e) => ({ ...e, photo: err.message }));
    }
  }

  function validate() {
    const next = {};
    const required = {
      userName: 'Username', firstName: 'First name', lastName: 'Last name',
      userEmail: 'Email', contactNumber: 'Contact', userBirthdate: 'Birthdate',
    };
    for (const [key, label] of Object.entries(required)) {
      if (!form[key].trim()) next[key] = `${label} is required`;
    }
    if (form.userEmail && !/^\S+@\S+\.\S+$/.test(form.userEmail)) {
      next.userEmail = 'Enter a valid email';
    }
    // Mirrors the server rule so the round trip isn't needed to learn it.
    if (!form.password) next.password = 'Password is required';
    else if (form.password.length < 8) next.password = 'At least 8 characters';
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    // Two controls, one nullable column.
    const location =
      [form.state.trim(), form.country.trim()].filter(Boolean).join(', ') || null;

    setSubmitting(true);
    try {
      await register({
        userName: form.userName.trim(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        userEmail: form.userEmail.trim(),
        userContact: `${dial} ${form.contactNumber.trim()}`,
        userBirthdate: form.userBirthdate,
        location,
        profilePicture: photo,
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const eye = (shown, toggle, label) => (
    <button
      type="button"
      className={styles.eye}
      onClick={toggle}
      aria-label={shown ? `Hide ${label}` : `Show ${label}`}
    >
      {shown ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  return (
    <div className={styles.page}>
      <div className={`${styles.card} ${styles.register}`}>
        <div className={styles.brandRow}>
          <Brand />
        </div>

        <div className={styles.headingBlock}>
          <h1 className={styles.heading}>Create your account</h1>
          <p className={styles.subheading}>
            Start tracking your bike&apos;s service history.
          </p>
        </div>

        <SegmentedControl
          activeTo="/register"
          segments={[
            { label: 'Log in', to: '/login' },
            { label: 'Register', to: '/register' },
          ]}
        />

        {submitError && (
          <ErrorState error={submitError} title="Could not create account" />
        )}

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          {/* profilePicture is nullable — this whole block is optional. */}
          <div className={styles.photoBlock}>
            <span className={styles.photoWell}>
              {photo ? (
                <img className={styles.photoPreview} src={photo} alt="" />
              ) : (
                <Camera size={24} aria-hidden="true" />
              )}
            </span>
            <span className={styles.photoText}>
              <span className={styles.photoLabel}>Profile picture</span>
              <span className={styles.photoHint}>
                Optional — add a photo of you or your bike.
              </span>
              <span className={styles.photoActions}>
                <Button
                  variant="secondary"
                  brandLabel
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                >
                  <Upload size={15} aria-hidden="true" />
                  Choose photo
                </Button>
                {photo && (
                  <button
                    type="button"
                    className={styles.photoRemove}
                    onClick={() => {
                      setPhoto(null);
                      if (photoInputRef.current) photoInputRef.current.value = '';
                    }}
                  >
                    Remove
                  </button>
                )}
              </span>
              {errors.photo && (
                <span className={styles.photoHint} role="alert">
                  {errors.photo}
                </span>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className={styles.photoInput}
                onChange={onPhotoPicked}
              />
            </span>
          </div>

          <TextField
            label="Username" name="userName" autoComplete="username"
            placeholder="amir.hakim" value={form.userName}
            onChange={set('userName')} error={errors.userName}
          />

          <div className={styles.grid}>
            <TextField
              label="First name" name="firstName" autoComplete="given-name"
              placeholder="Amir" value={form.firstName}
              onChange={set('firstName')} error={errors.firstName}
            />
            <TextField
              label="Last name" name="lastName" autoComplete="family-name"
              placeholder="Hakim" value={form.lastName}
              onChange={set('lastName')} error={errors.lastName}
            />
          </div>

          <TextField
            label="Email" type="email" name="userEmail" autoComplete="email"
            placeholder="you@example.com" value={form.userEmail}
            onChange={set('userEmail')} error={errors.userEmail}
          />

          <PhoneField
            label="Contact"
            name="contactNumber"
            countries={COUNTRIES}
            dial={dial}
            onDialChange={setDial}
            autoComplete="tel-national"
            placeholder="12-345 6789"
            value={form.contactNumber}
            onChange={set('contactNumber')}
            error={errors.contactNumber}
          />

          <div className={styles.grid}>
            <TextField
              label="Password" name="password" autoComplete="new-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="At least 8 characters"
              value={form.password} onChange={set('password')}
              error={errors.password}
              trailing={eye(showPassword, () => setShowPassword((v) => !v), 'password')}
            />
            <TextField
              label="Confirm password" name="confirmPassword"
              autoComplete="new-password"
              type={showConfirm ? 'text' : 'password'}
              placeholder="Re-enter password"
              value={form.confirmPassword} onChange={set('confirmPassword')}
              error={errors.confirmPassword}
              trailing={eye(showConfirm, () => setShowConfirm((v) => !v), 'confirm password')}
            />
          </div>

          {/* Birthdate spans the full row — it no longer shares a line. */}
          <TextField
            label="Birthdate" type="date" name="userBirthdate" mono
            value={form.userBirthdate} onChange={set('userBirthdate')}
            error={errors.userBirthdate}
          />

          {/* State + Country are joined into the single `location` column. */}
          <div className={styles.grid}>
            {stateOptions ? (
              <SelectField
                label="State" name="state" placeholder="Select a state"
                value={form.state} onChange={set('state')}
                options={stateOptions.map((s) => ({ value: s, label: s }))}
              />
            ) : (
              <TextField
                label="State / Province" name="state"
                placeholder="State or province"
                value={form.state} onChange={set('state')}
              />
            )}
            <SelectField
              label="Country" name="country"
              value={form.country} onChange={onCountryChange}
              options={COUNTRIES.map((c) => ({ value: c.name, label: c.name }))}
            />
          </div>

          <Button variant="primary" fullWidth type="submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <p className={styles.footer}>
          Already have an account?{' '}
          <Link className={styles.footerLink} to="/login">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
