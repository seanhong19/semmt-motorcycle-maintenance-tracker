import { useCallback, useState } from "react";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button/Button";
import EmptyState from "../components/ui/EmptyState/EmptyState";
import ErrorState from "../components/ui/ErrorState/ErrorState";
import FileDropZone from "../components/ui/FileDropZone/FileDropZone";
import Spinner from "../components/ui/Spinner/Spinner";
import {
  SelectField,
  TextField,
  TextareaField,
} from "../components/ui/Field/Field";
import MobileAppBar from "../components/layout/MobileAppBar/MobileAppBar";
import PageContent from "../components/layout/PageContent/PageContent";
import PageHeader from "../components/layout/PageHeader/PageHeader";
import { useBreakpoint } from "../hooks/useBreakpoint";
import useApi from "../hooks/useApi";
import api from "../lib/api";
import styles from "./LogServicePage.module.css";

/*
 * Screen 5 · Log Service — POST /api/services.
 *
 * Submitted as multipart/form-data when an invoice photo is attached (multer
 * handles it server-side and stores the file under server/uploads/), so the
 * same endpoint serves both cases.
 */
const today = () => new Date().toISOString().slice(0, 10);

export default function LogServicePage() {
  const breakpoint = useBreakpoint();
  const navigate = useNavigate();
  const isMobile = breakpoint === "mobile";

  const bikesFetcher = useCallback(() => api.get("/motorcycles"), []);
  const shopsFetcher = useCallback(() => api.get("/workshops"), []);
  const { data: motorcycles, loading: loadingBikes } = useApi(bikesFetcher);
  const { data: workshops, loading: loadingShops } = useApi(shopsFetcher);

  const [form, setForm] = useState({
    motorcycleId: "",
    workshopId: "",
    serviceDate: today(),
    serviceMileage: "",
    totalCost: "",
    notes: "",
  });
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (key) => (event) => {
    setForm((f) => ({ ...f, [key]: event.target.value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate() {
    const next = {};
    if (!form.motorcycleId) next.motorcycleId = "Choose a motorcycle";
    if (!form.workshopId) next.workshopId = "Choose a workshop";
    if (!form.serviceDate) next.serviceDate = "Required";
    if (form.serviceMileage === "") next.serviceMileage = "Required";
    else if (!/^\d+$/.test(form.serviceMileage))
      next.serviceMileage = "Whole number only";
    if (form.totalCost === "") next.totalCost = "Required";
    else if (!/^\d+(\.\d{1,2})?$/.test(form.totalCost)) {
      next.totalCost = "e.g. 182.50";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaveError(null);
    if (!validate()) return;

    setSaving(true);
    try {
      if (file) {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, v));
        fd.append("invoicePhoto", file);
        await api.postForm("/services", fd);
      } else {
        await api.post("/services", form);
      }
      navigate("/history");
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }

  const loading = loadingBikes || loadingShops;

  // A service record needs both a bike and a workshop to reference.
  const blocker =
    !loading && (!motorcycles?.length || !workshops?.length) ? (
      <EmptyState
        icon={Plus}
        title={
          !motorcycles?.length
            ? "Add a motorcycle first"
            : "Add a workshop first"
        }
        body={
          !motorcycles?.length
            ? "A service record has to be attached to one of your motorcycles."
            : "A service record has to be attached to one of your workshops."
        }
        action={
          <Button
            variant="primary"
            to={!motorcycles?.length ? "/motorcycles/new" : "/workshops/new"}
          >
            {!motorcycles?.length ? "Add motorcycle" : "Add workshop"}
          </Button>
        }
      />
    ) : null;

  const actions = (
    <div className={styles.actions}>
      <Button variant="secondary" onClick={() => navigate(-1)} type="button">
        Cancel
      </Button>
      <Button
        variant="primary"
        type="submit"
        form="log-service-form"
        disabled={saving || Boolean(blocker)}
      >
        {saving ? "Saving…" : "Save record"}
      </Button>
    </div>
  );

  const body = loading ? (
    <Spinner label="Loading…" />
  ) : blocker ? (
    blocker
  ) : (
    <form
      id="log-service-form"
      className={styles.form}
      onSubmit={onSubmit}
      noValidate
    >
      {saveError && (
        <ErrorState error={saveError} title="Could not save record" />
      )}

      <SelectField
        label="Motorcycle"
        name="motorcycleId"
        placeholder="Select a motorcycle"
        value={form.motorcycleId}
        onChange={set("motorcycleId")}
        error={errors.motorcycleId}
        options={motorcycles.map((m) => ({
          value: m.id,
          label: `${m.motorcycleType} · ${m.plateNumber}`,
        }))}
      />
      <Button
        variant="tertiary"
        className={styles.addLink}
        to="/motorcycles/new"
      >
        <Plus size={16} aria-hidden="true" />
        Add new motorcycle
      </Button>

      <SelectField
        label="Workshop"
        name="workshopId"
        placeholder="Select a workshop"
        value={form.workshopId}
        onChange={set("workshopId")}
        error={errors.workshopId}
        options={workshops.map((w) => ({
          value: w.id,
          label: `${w.workshopName} · ${w.workshopAddress}`,
        }))}
      />
      <Button variant="tertiary" className={styles.addLink} to="/workshops/new">
        <Plus size={16} aria-hidden="true" />
        Add new workshop
      </Button>

      <div className={styles.row}>
        <TextField
          label="Service date"
          type="date"
          name="serviceDate"
          mono
          value={form.serviceDate}
          onChange={set("serviceDate")}
          error={errors.serviceDate}
        />
        <TextField
          label="Mileage at service"
          name="serviceMileage"
          mono
          inputMode="numeric"
          placeholder="e.g. 17900"
          value={form.serviceMileage}
          onChange={set("serviceMileage")}
          error={errors.serviceMileage}
        />
      </div>

      {/* totalCost is Decimal(10,2) — kept as a string end to end. */}
      <TextField
        label="Total cost (RM)"
        name="totalCost"
        mono
        inputMode="decimal"
        prefix="RM"
        placeholder="182.50"
        value={form.totalCost}
        onChange={set("totalCost")}
        error={errors.totalCost}
      />

      <TextareaField
        label="Notes (optional)"
        name="notes"
        placeholder="What was done during this visit?"
        value={form.notes}
        onChange={set("notes")}
      />

      <FileDropZone label="Invoice photo" file={file} onChange={setFile} />

      {isMobile && actions}
    </form>
  );

  if (isMobile) {
    return (
      <div className={styles.page}>
        <MobileAppBar title="Log service" backTo="/history" />
        <PageContent narrow>{body}</PageContent>
      </div>
    );
  }

  return (
    // Centred: it is a standalone form with no side panel beside it.
    <PageContent narrow center>
      <PageHeader
        title="Log service record"
        subtitle="Record a workshop visit"
        actions={blocker ? null : actions}
      />
      {body}
    </PageContent>
  );
}
