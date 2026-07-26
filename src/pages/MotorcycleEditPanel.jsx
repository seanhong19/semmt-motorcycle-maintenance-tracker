import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import Divider from '../components/ui/Divider/Divider';
import { TextField } from '../components/ui/Field/Field';
import IntervalEditor from '../components/domain/IntervalEditor/IntervalEditor';
import Drawer from '../components/layout/Drawer/Drawer';
import MobileAppBar from '../components/layout/MobileAppBar/MobileAppBar';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { getIntervalsForMotorcycle, getMotorcycleById } from '../mocks/data';
import styles from './EditPanel.module.css';

/*
 * Motorcycle edit — the desktop `Edit Drawer` (L2396) and the mobile
 * full-screen Edit artboard (L1459) are the same component at two tiers.
 *
 * Fields map directly to Prisma Motorcycle: motorcycleType, plateNumber,
 * currentMileage, avgKmPerDay. The ServiceInterval editor lives here because
 * the export never gave intervals their own screen (its numbering skips "3").
 */
export default function MotorcycleEditPanel() {
  const { id } = useParams();
  const navigate = useNavigate();
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === 'mobile';

  const motorcycle = getMotorcycleById(id);
  const close = () => navigate('/motorcycles');

  if (!motorcycle) {
    return (
      <Drawer title="Not found" fullScreen={isMobile} onClose={close}>
        <p className={styles.missing}>That motorcycle no longer exists.</p>
      </Drawer>
    );
  }

  const intervals = getIntervalsForMotorcycle(motorcycle.id);

  const body = (
    <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
      <TextField
        label="Motorcycle type"
        name="motorcycleType"
        defaultValue={motorcycle.motorcycleType}
      />
      <TextField
        label="Plate number"
        name="plateNumber"
        mono
        defaultValue={motorcycle.plateNumber}
      />
      <TextField
        label="Current mileage (km)"
        name="currentMileage"
        mono
        inputMode="numeric"
        defaultValue={motorcycle.currentMileage}
      />
      {/* avgKmPerDay is nullable in the schema — blank is a valid value. */}
      <TextField
        label="Average km per day"
        name="avgKmPerDay"
        mono
        inputMode="numeric"
        defaultValue={motorcycle.avgKmPerDay ?? ''}
        placeholder="Optional"
      />

      <Divider />

      <span className={styles.sectionLabel}>Service intervals</span>
      <IntervalEditor intervals={intervals} />

      <div className={styles.actions}>
        <Button variant="secondary" onClick={close}>
          Cancel
        </Button>
        <Button variant="primary">Save changes</Button>
      </div>
    </form>
  );

  if (isMobile) {
    return (
      <div className={styles.mobilePage}>
        <MobileAppBar title="Edit motorcycle" backTo="/motorcycles" />
        <div className={styles.mobileBody}>
          <Drawer title="Edit motorcycle" fullScreen>
            {body}
          </Drawer>
        </div>
      </div>
    );
  }

  return (
    <Drawer title="Edit motorcycle" onClose={close}>
      {body}
    </Drawer>
  );
}
