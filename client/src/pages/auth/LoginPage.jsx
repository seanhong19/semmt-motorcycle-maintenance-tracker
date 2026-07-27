import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Brand from '../../components/ui/Brand/Brand';
import Button from '../../components/ui/Button/Button';
import ErrorState from '../../components/ui/ErrorState/ErrorState';
import SegmentedControl from '../../components/ui/SegmentedControl/SegmentedControl';
import { TextField } from '../../components/ui/Field/Field';
import useAuth from '../../hooks/useAuth';
import styles from './AuthLayout.module.css';

/* Screen 1 · Auth — wired to POST /api/auth/login. */
export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ userEmail: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (event) => {
    setForm((f) => ({ ...f, [key]: event.target.value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate() {
    const next = {};
    if (!form.userEmail.trim()) next.userEmail = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.userEmail)) next.userEmail = 'Enter a valid email';
    if (!form.password) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login(form.userEmail.trim(), form.password);
      // Return the user where they were headed before the guard bounced them.
      navigate(location.state?.from ?? '/dashboard', { replace: true });
    } catch (err) {
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={`${styles.card} ${styles.login}`}>
        <div className={styles.brandRow}>
          <Brand />
        </div>

        <div className={styles.headingBlock}>
          <h1 className={styles.heading}>Welcome back</h1>
          <p className={styles.subheading}>
            Track service by mileage, not just time.
          </p>
        </div>

        <SegmentedControl
          activeTo="/login"
          segments={[
            { label: 'Log in', to: '/login' },
            { label: 'Register', to: '/register' },
          ]}
        />

        {submitError && <ErrorState error={submitError} title="Could not log in" />}

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <TextField
            label="Email"
            type="email"
            name="userEmail"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.userEmail}
            onChange={set('userEmail')}
            error={errors.userEmail}
          />
          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={form.password}
            onChange={set('password')}
            error={errors.password}
            trailing={
              <button
                type="button"
                className={styles.eye}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />
          <Button variant="primary" fullWidth type="submit" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </Button>
        </form>

        <p className={styles.footer}>
          New to SEMMT?{' '}
          <Link className={styles.footerLink} to="/register">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
