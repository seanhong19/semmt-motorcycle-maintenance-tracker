import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import { TextField } from '../components/ui/Field/Field';
import Drawer from '../components/layout/Drawer/Drawer';
import MobileAppBar from '../components/layout/MobileAppBar/MobileAppBar';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { getWorkshopById } from '../mocks/data';
import styles from './EditPanel.module.css';

/*
 * Workshop edit — desktop `Edit Drawer` (L4109) / mobile full screen (L3320).
 * Fields map to Prisma Workshop: workshopName, workshopAddress,
 * workshopContact, workshopWorkingHour.
 */
export default function WorkshopEditPanel() {
  const { id } = useParams();
  const navigate = useNavigate();
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === 'mobile';

  const workshop = getWorkshopById(id);
  const close = () => navigate('/workshops');

  if (!workshop) {
    return (
      <Drawer title="Not found" fullScreen={isMobile} onClose={close}>
        <p className={styles.missing}>That workshop no longer exists.</p>
      </Drawer>
    );
  }

  const body = (
    <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
      <TextField
        label="Workshop name"
        name="workshopName"
        defaultValue={workshop.workshopName}
      />
      <TextField
        label="Address"
        name="workshopAddress"
        defaultValue={workshop.workshopAddress}
      />
      <TextField
        label="Contact"
        name="workshopContact"
        type="tel"
        mono
        defaultValue={workshop.workshopContact}
      />
      <TextField
        label="Working hours"
        name="workshopWorkingHour"
        defaultValue={workshop.workshopWorkingHour}
      />

      <div className={styles.actions}>
        <Button variant="secondary" onClick={close}>
          Cancel
        </Button>
        <Button variant="primary">Save workshop</Button>
      </div>
    </form>
  );

  if (isMobile) {
    return (
      <div className={styles.mobilePage}>
        <MobileAppBar title="Edit workshop" backTo="/workshops" />
        <div className={styles.mobileBody}>
          <Drawer title="Edit workshop" fullScreen>
            {body}
          </Drawer>
        </div>
      </div>
    );
  }

  return (
    <Drawer title="Edit workshop" onClose={close}>
      {body}
    </Drawer>
  );
}
