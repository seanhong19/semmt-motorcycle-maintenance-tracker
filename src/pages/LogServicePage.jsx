import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import FileDropZone from '../components/ui/FileDropZone/FileDropZone';
import {
  SelectField,
  TextField,
  TextareaField,
} from '../components/ui/Field/Field';
import MobileAppBar from '../components/layout/MobileAppBar/MobileAppBar';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { motorcycles, workshops } from '../mocks/data';
import styles from './LogServicePage.module.css';

/*
 * Screen 5 · Log Service (artboards L5024 / L5587 / L6014).
 *
 * Maps 1:1 onto Prisma Service: motorcycleId, workshopId, serviceDate,
 * serviceMileage, totalCost, notes, invoicePhoto.
 *
 * Presentational only — no submit handler, per the mock-data-only constraint.
 */
export default function LogServicePage() {
  const breakpoint = useBreakpoint();
  const navigate = useNavigate();
  const isMobile = breakpoint === 'mobile';

  const cancel = () => navigate(-1);

  const actions = (
    <div className={styles.actions}>
      <Button variant="secondary" onClick={cancel}>
        Cancel
      </Button>
      <Button variant="primary">Save record</Button>
    </div>
  );

  const form = (
    <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
      <SelectField
        label="Motorcycle"
        name="motorcycleId"
        options={motorcycles.map((motorcycle) => ({
          value: motorcycle.id,
          label: `${motorcycle.motorcycleType} · ${motorcycle.plateNumber}`,
        }))}
      />
      <Button variant="tertiary" className={styles.addLink} to="/motorcycles">
        <Plus size={16} aria-hidden="true" />
        Add new motorcycle
      </Button>

      <SelectField
        label="Workshop"
        name="workshopId"
        options={workshops.map((workshop) => ({
          value: workshop.id,
          label: `${workshop.workshopName} · ${workshop.workshopAddress}`,
        }))}
      />
      <Button variant="tertiary" className={styles.addLink} to="/workshops">
        <Plus size={16} aria-hidden="true" />
        Add new workshop
      </Button>

      <div className={styles.row}>
        {/* serviceDate is @db.Date — an ISO date string. */}
        <TextField
          label="Service date"
          type="date"
          name="serviceDate"
          mono
          defaultValue="2026-05-14"
        />
        <TextField
          label="Mileage at service"
          name="serviceMileage"
          mono
          inputMode="numeric"
          placeholder="17,900"
        />
      </div>

      {/* totalCost is Decimal(10,2) — kept as a string, never a float. */}
      <TextField
        label="Total cost (RM)"
        name="totalCost"
        mono
        inputMode="decimal"
        prefix="RM"
        placeholder="182.50"
      />

      {/* notes is nullable in the schema. */}
      <TextareaField
        label="Notes (optional)"
        name="notes"
        placeholder="What was done during this visit?"
      />

      {/* invoicePhoto is nullable in the schema. */}
      <FileDropZone
        label="Invoice photo"
        fileName="resit_ahseng_0514.jpg"
        fileSize="1.2 MB"
      />

      {isMobile && actions}
    </form>
  );

  if (isMobile) {
    return (
      <div className={styles.page}>
        <MobileAppBar title="Log service" backTo="/history" />
        <PageContent narrow>{form}</PageContent>
      </div>
    );
  }

  return (
    <PageContent narrow>
      <PageHeader
        title="Log service record"
        subtitle="Record a workshop visit"
        actions={actions}
      />
      {form}
    </PageContent>
  );
}
