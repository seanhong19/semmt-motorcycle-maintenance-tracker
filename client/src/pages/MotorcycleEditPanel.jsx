import { useCallback, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import Button from "../components/ui/Button/Button";
import Divider from "../components/ui/Divider/Divider";
import ErrorState from "../components/ui/ErrorState/ErrorState";
import Spinner from "../components/ui/Spinner/Spinner";
import { TextField } from "../components/ui/Field/Field";
import IntervalEditor from "../components/domain/IntervalEditor/IntervalEditor";
import Drawer from "../components/layout/Drawer/Drawer";
import MobileAppBar from "../components/layout/MobileAppBar/MobileAppBar";
import { useBreakpoint } from "../hooks/useBreakpoint";
import useApi from "../hooks/useApi";
import api from "../lib/api";
import styles from "./EditPanel.module.css";

/*
 * React Router renders the same component for /motorcycles/new and
 * /motorcycles/:id/edit, so React reuses the instance across those routes and
 * carries local state with it — which is how the Add form ended up showing the
 * last-edited bike. Keying on the route param forces a clean remount, so every
 * open starts from scratch.
 */
export default function MotorcycleEditPanel() {
  const { id } = useParams();
  return <MotorcyclePanel key={id ?? "new"} id={id} />;
}

function MotorcyclePanel({ id }) {
  const isCreate = !id;
  const navigate = useNavigate();
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "mobile";
  const { refetch: refetchList } = useOutletContext() ?? {};

  const fetcher = useCallback(() => api.get(`/motorcycles/${id}`), [id]);
  const {
    data: bike,
    loading,
    error,
    refetch,
  } = useApi(fetcher, {
    enabled: !isCreate,
  });

  const [form, setForm] = useState(null);
  // Create mode only: intervals staged locally until the bike exists.
  const [draftIntervals, setDraftIntervals] = useState([]);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  const close = () => navigate("/motorcycles");

  // Blank when creating; seeded from the record once it loads when editing.
  const values = form ?? {
    motorcycleType: bike?.motorcycleType ?? "",
    plateNumber: bike?.plateNumber ?? "",
    currentMileage: bike ? String(bike.currentMileage) : "",
    avgKmPerDay: bike?.avgKmPerDay != null ? String(bike.avgKmPerDay) : "",
  };

  const set = (key) => (event) => {
    setForm({ ...values, [key]: event.target.value });
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate() {
    const next = {};
    if (!values.motorcycleType.trim()) next.motorcycleType = "Required";
    if (!values.plateNumber.trim()) next.plateNumber = "Required";
    if (values.currentMileage === "") next.currentMileage = "Required";
    else if (!/^\d+$/.test(values.currentMileage))
      next.currentMileage = "Whole number only";
    if (values.avgKmPerDay !== "" && !/^\d+$/.test(values.avgKmPerDay)) {
      next.avgKmPerDay = "Whole number only";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaveError(null);
    if (!validate()) return;

    const payload = {
      motorcycleType: values.motorcycleType.trim(),
      plateNumber: values.plateNumber.trim(),
      currentMileage: Number(values.currentMileage),
      avgKmPerDay:
        values.avgKmPerDay === "" ? null : Number(values.avgKmPerDay),
    };

    setSaving(true);
    try {
      if (isCreate) {
        const created = await api.post("/motorcycles", payload);
        /*
         * Intervals need the new motorcycle's id as a foreign key, so they are
         * created immediately after the bike itself. Sequential rather than
         * parallel so a failure part-way is easier to reason about.
         */
        for (const interval of draftIntervals) {
          await api.post("/intervals", {
            motorcycleId: created.id,
            itemName: interval.itemName,
            intervalKm: interval.intervalKm,
            lastServiceMileage: interval.lastServiceMileage,
          });
        }
      } else {
        await api.patch(`/motorcycles/${id}`, payload);
      }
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
      await api.delete(`/motorcycles/${id}`);
      await refetchList?.();
      close();
    } catch (err) {
      setSaveError(err);
      setSaving(false);
    }
  }

  const title = isCreate ? "Add motorcycle" : "Edit motorcycle";

  let body;
  if (loading && !bike) {
    body = <Spinner label="Loading motorcycle…" />;
  } else if (error) {
    body = <ErrorState error={error} onRetry={refetch} />;
  } else {
    body = (
      <>
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          {saveError && <ErrorState error={saveError} title="Could not save" />}

          <TextField
            label="Motorcycle type"
            name="motorcycleType"
            placeholder="e.g. Yamaha Y15ZR"
            value={values.motorcycleType}
            onChange={set("motorcycleType")}
            error={errors.motorcycleType}
          />
          <TextField
            label="Plate number"
            name="plateNumber"
            mono
            placeholder="e.g. WVX 1234"
            value={values.plateNumber}
            onChange={set("plateNumber")}
            error={errors.plateNumber}
          />
          <TextField
            label="Current mileage (km)"
            name="currentMileage"
            mono
            inputMode="numeric"
            placeholder="e.g. 18420"
            value={values.currentMileage}
            onChange={set("currentMileage")}
            error={errors.currentMileage}
          />
          {/* avgKmPerDay is nullable — blank is valid. */}
          <TextField
            label="Average km per day"
            name="avgKmPerDay"
            mono
            inputMode="numeric"
            placeholder="e.g. 40"
            value={values.avgKmPerDay}
            onChange={set("avgKmPerDay")}
            error={errors.avgKmPerDay}
          />

          <Divider />

          <span className={styles.sectionLabel}>Service intervals</span>
          {isCreate ? (
            <IntervalEditor
              intervals={draftIntervals}
              onChange={setDraftIntervals}
              defaultLastMileage={
                /^\d+$/.test(values.currentMileage)
                  ? Number(values.currentMileage)
                  : undefined
              }
            />
          ) : (
            <IntervalEditor
              motorcycleId={id}
              intervals={bike?.intervals ?? []}
              onChanged={refetch}
              defaultLastMileage={bike?.currentMileage}
            />
          )}

          <div className={styles.actions}>
            <Button variant="secondary" onClick={close} type="button">
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving
                ? "Saving…"
                : isCreate
                  ? "Add motorcycle"
                  : "Save changes"}
            </Button>
          </div>
        </form>

        {!isCreate && (
          <>
            <Divider />
            <button type="button" className={styles.danger} onClick={onDelete}>
              Delete this motorcycle
            </button>
            <p className={styles.hint}>
              This also removes its service records and intervals.
            </p>
          </>
        )}
      </>
    );
  }

  if (isMobile) {
    return (
      <div className={styles.mobilePage}>
        <MobileAppBar title={title} backTo="/motorcycles" />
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
