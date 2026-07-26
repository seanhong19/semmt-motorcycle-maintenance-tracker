import { Link } from 'react-router-dom';
import Avatar from '../../components/ui/Avatar/Avatar';
import Brand from '../../components/ui/Brand/Brand';
import Button from '../../components/ui/Button/Button';
import SegmentedControl from '../../components/ui/SegmentedControl/SegmentedControl';
import { TextField } from '../../components/ui/Field/Field';
import styles from './AuthLayout.module.css';

/*
 * Screen 1b · Register (artboards L10070 / L10599 / L11128).
 *
 * Field names map 1:1 onto the Prisma User model: userName, firstName,
 * lastName, userEmail, userContact, userBirthdate, location, profilePicture.
 */
export default function RegisterPage() {
  return (
    <div className={styles.page}>
      <div className={`${styles.card} ${styles.register}`}>
        <div className={styles.brandRow}>
          <Brand />
        </div>

        <h1 className={styles.heading}>Create your account</h1>

        <SegmentedControl
          activeTo="/register"
          segments={[
            { label: 'Log in', to: '/login' },
            { label: 'Register', to: '/register' },
          ]}
        />

        <form
          className={styles.form}
          onSubmit={(event) => event.preventDefault()}
        >
          {/* profilePicture — nullable in the schema, so this is optional. */}
          <div className={styles.uploader}>
            <Avatar user={null} size={76} />
            <Button variant="secondary" brandLabel>
              Choose photo
            </Button>
          </div>

          <TextField
            label="Username"
            name="userName"
            autoComplete="username"
            placeholder="amir.hakim"
          />

          <div className={styles.grid}>
            <TextField
              label="First name"
              name="firstName"
              autoComplete="given-name"
              placeholder="Amir"
            />
            <TextField
              label="Last name"
              name="lastName"
              autoComplete="family-name"
              placeholder="Hakim"
            />
          </div>

          <TextField
            label="Email"
            type="email"
            name="userEmail"
            autoComplete="email"
            placeholder="you@example.com"
          />

          <TextField
            label="Contact"
            name="userContact"
            type="tel"
            autoComplete="tel"
            prefix="+60"
            mono
            placeholder="12-345 6789"
          />

          <div className={styles.grid}>
            <TextField
              label="Password"
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder="••••••••"
            />
            <TextField
              label="Confirm password"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </div>

          <div className={styles.grid}>
            {/* userBirthdate is @db.Date — an ISO date string. */}
            <TextField
              label="Birthdate"
              type="date"
              name="userBirthdate"
              mono
            />
            {/* location is nullable in the schema. */}
            <TextField
              label="Location"
              name="location"
              placeholder="Selangor, Malaysia"
            />
          </div>

          <Button variant="primary" fullWidth to="/dashboard">
            Create account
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
