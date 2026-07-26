import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import IconButton from '../../ui/IconButton/IconButton';
import styles from './MobileAppBar.module.css';

/** @param {string} [backTo]  explicit destination; defaults to history back */
export default function MobileAppBar({ title, backTo }) {
  const navigate = useNavigate();

  return (
    <header className={styles.bar}>
      <IconButton
        variant="bare"
        label="Go back"
        onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
      >
        <ArrowLeft size={20} aria-hidden="true" />
      </IconButton>
      <h1 className={styles.title}>{title}</h1>
    </header>
  );
}
