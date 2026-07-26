import { Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import Brand from '../../components/ui/Brand/Brand';
import Button from '../../components/ui/Button/Button';
import SegmentedControl from '../../components/ui/SegmentedControl/SegmentedControl';
import { TextField } from '../../components/ui/Field/Field';
import styles from './AuthLayout.module.css';

/*
 * Screen 1 · Auth (artboards L26 desktop / L217 tablet / L408 mobile).
 *
 * Presentational only — no auth call, matching the mock-data-only constraint.
 * The export defines no validation or error styling, so none is invented here.
 */
export default function LoginPage() {
  return (
    <div className={styles.page}>
      <div className={`${styles.card} ${styles.login}`}>
        <div className={styles.brandRow}>
          <Brand />
        </div>

        <h1 className={styles.heading}>Welcome back</h1>

        <SegmentedControl
          activeTo="/login"
          segments={[
            { label: 'Log in', to: '/login' },
            { label: 'Register', to: '/register' },
          ]}
        />

        <form
          className={styles.form}
          onSubmit={(event) => event.preventDefault()}
        >
          <TextField
            label="Email"
            type="email"
            name="userEmail"
            autoComplete="email"
            placeholder="you@example.com"
          />
          <TextField
            label="Password"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            trailing={
              <span className={styles.eye}>
                <Eye size={16} aria-hidden="true" />
              </span>
            }
          />
          <Button variant="primary" fullWidth to="/dashboard">
            Log in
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
