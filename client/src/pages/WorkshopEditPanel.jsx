import { useCallback, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import Divider from '../components/ui/Divider/Divider';
import ErrorState from '../components/ui/ErrorState/ErrorState';
import Spinner from '../components/ui/Spinner/Spinner';
import { PhoneField, SelectField, TextField } from '../components/ui/Field/Field';
import TimePicker from '../components/ui/TimePicker/TimePicker';
import Drawer from '../components/layout/Drawer/Drawer';
import MobileAppBar from '../components/layout/MobileAppBar/MobileAppBar';
import { useBreakpoint } from '../hooks/useBreakpoint';
import useApi from '../hooks/useApi';
import api from '../lib/api';
import { COUNTRIES, splitPhone } from '../lib/countries';
import {
  DAYS,
  DEFAULT_SCHEDULE,
  formatSchedule,
  parseSchedule,
} from '../lib/schedule';
import styles from './EditPanel.module.css';

/*
 * Workshop create + edit — /workshops/new and /workshops/:id/edit.
 *
 * Two fields are composites over a single database column:
 *   - workshopContact      = dial code + national number
 *   - workshopWorkingHour  = day range + opening/closing time
 * Both are formatted on save and parsed back on load, so neither needs a
 * schema change.
 *
 * Delete can legitimately fail: Service.workshop is onDelete: Restrict, so the
 * server returns 409 while any service record still references this shop.
 *
 * Keyed remount (below) stops /new inheriting state from /:id/edit.
 */
export default function WorkshopEditPanel() {
  const { id } = useParams();
  return <WorkshopPanel key={id ?? 'new'} id={id} />;
}

function WorkshopPanel({ id }) {
  const isCreate = !id;
  const navigate = useNavigate();
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === 'mobile';
  const { refetch: refetchList } = useOutletContext() ?? {};

  const fetcher = useCallback(() => api.get(`/workshops/${id}`), [id]);
  const { data: workshop, loading, error, refetch } = useApi(fetcher, {
    enabled: !isCreate,
  });

  const [form, setForm] = useState(null);
  const [phone, setPhone] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  const close = () => navigate('/workshops');

  // Seeded from the record once it loads; blank when creating.
  const values = form ?? {
    workshopName: workshop?.workshopName ?? '',
    workshopAddress: workshop?.workshopAddress ?? '',
  };
  const phoneValues = phone ?? splitPhone(workshop?.workshopContact);
  const scheduleValues =
    schedule ??
    (workshop ? parseSchedule(workshop.workshopWorkingHour) : { ...DEFAULT_SCHEDULE });

  const set = (key) => (event) => {
    setForm({ ...values, [key]: event.target.value });
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const setPhonePart = (key) => (next) => {
    setPhone({ ...phoneValues, [key]: next });
    setErrors((e) => ({ ...e, workshopContact: undefined }));
  };
  const setSchedulePart = (key) => (event) => {
    setSchedule({ ...scheduleValues, [key]: event.target.value });
  };
  // TimePicker hands back a plain string, not an event.
  const setTimePart = (key) => (next) => {
    setSchedule({ ...scheduleValues, [key]: next });
  };

  function validate() {
    const next = {};
    if (!values.workshopName.trim()) next.workshopName = 'Required';
    if (!values.workshopAddress.trim()) next.workshopAddress = 'Required';
    if (!phoneValues.number.trim()) next.workshopContact = 'Required';
    else if (!/\d/.test(phoneValues.number)) {
      next.workshopContact = 'Enter a phone number';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaveError(null);
    if (!validate()) return;

    const payload = {
      workshopName: values.workshopName.trim(),
      workshopAddress: values.workshopAddress.trim(),
      workshopContact: `${phoneValues.dial} ${phoneValues.number.trim()}`,
      workshopWorkingHour: formatSchedule(scheduleValues),
    };

    setSaving(true);
    try {
      if (isCreate) await api.post('/workshops', payload);
      else await api.patch(`/workshops/${id}`, payload);
      await refetchList?.();
      close();
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    setSaveError(null);
    setSaving(true);
    try {
      await api.delete(`/workshops/${id}`);
      await refetchList?.();
      close();
    } catch (err) {
      // 409 when service records still reference this workshop.
      setSaveError(err);
      setSaving(false);
    }
  }

  const title = isCreate ? 'Add workshop' : 'Edit workshop';
  const dayOptions = DAYS.map((d) => ({ value: d, label: d }));

  let body;
  if (loading && !workshop) {
    body = <Spinner label="Loading workshop…" />;
  } else if (error) {
    body = <ErrorState error={error} onRetry={refetch} />;
  } else {
    body = (
      <>
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          {saveError && <ErrorState error={saveError} title="Could not save" />}

          <TextField
            label="Workshop name" name="workshopName"
            placeholder="e.g. Ah Seng Motor"
            value={values.workshopName} onChange={set('workshopName')}
            error={errors.workshopName}
          />
          <TextField
            label="Address" name="workshopAddress"
            placeholder="e.g. Petaling Jaya, Selangor"
            value={values.workshopAddress} onChange={set('workshopAddress')}
            error={errors.workshopAddress}
          />

          <PhoneField
            label="Contact"
            countries={COUNTRIES}
            dial={phoneValues.dial}
            onDialChange={setPhonePart('dial')}
            placeholder="12-345 6789"
            value={phoneValues.number}
            onChange={(event) => setPhonePart('number')(event.target.value)}
            error={errors.workshopContact}
          />

          {/* workshopWorkingHour is one column; these four combine into it. */}
          <span className={styles.sectionLabel}>Working hours</span>
          <div className={styles.pairRow}>
            <SelectField
              label="Open from" value={scheduleValues.fromDay}
              onChange={setSchedulePart('fromDay')} options={dayOptions}
            />
            <SelectField
              label="Open until" value={scheduleValues.toDay}
              onChange={setSchedulePart('toDay')} options={dayOptions}
            />
          </div>
          <TimePicker
            label="Opening time"
            value={scheduleValues.openTime}
            onChange={setTimePart('openTime')}
          />
          <TimePicker
            label="Closing time"
            value={scheduleValues.closeTime}
            onChange={setTimePart('closeTime')}
          />
          <p className={styles.hint}>
            Saved as “{formatSchedule(scheduleValues)}”.
          </p>

          <div className={styles.actions}>
            <Button variant="secondary" onClick={close} type="button">
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : isCreate ? 'Add workshop' : 'Save workshop'}
            </Button>
          </div>
        </form>

        {!isCreate && (
          <>
            <Divider />
            <button type="button" className={styles.danger} onClick={onDelete}>
              Delete this workshop
            </button>
            <p className={styles.hint}>
              Not possible while service records still reference it.
            </p>
          </>
        )}
      </>
    );
  }

  if (isMobile) {
    return (
      <div className={styles.mobilePage}>
        <MobileAppBar title={title} backTo="/workshops" />
        <div className={styles.mobileBody}>
          <Drawer title={title} fullScreen>
            {body}
          </Drawer>
        </div>
      </div>
    );
  }

  return (
    <Drawer title={title} onClose={close}>
      {body}
    </Drawer>
  );
}
