import { useCallback, useState } from 'react';
import { Bike } from 'lucide-react';
import Button from '../components/ui/Button/Button';
import EmptyState from '../components/ui/EmptyState/EmptyState';
import ErrorState from '../components/ui/ErrorState/ErrorState';
import Spinner from '../components/ui/Spinner/Spinner';
import MileageHero from '../components/domain/MileageHero/MileageHero';
import MotorcycleSelector from '../components/domain/MotorcycleSelector/MotorcycleSelector';
import ReminderCard from '../components/domain/ReminderCard/ReminderCard';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import useApi from '../hooks/useApi';
import api from '../lib/api';
import styles from './DashboardPage.module.css';

/*
 * Screen 7 · Dashboard — now backed by GET /api/dashboard.
 *
 * The reminder derivation runs SERVER-side (server/src/lib/maintenance.js) and
 * arrives pre-computed, so the client no longer recalculates it.
 */
export default function DashboardPage() {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === 'mobile';
  const [selectedId, setSelectedId] = useState(null);

  const fetcher = useCallback(
    () => api.get(`/dashboard${selectedId ? `?motorcycleId=${selectedId}` : ''}`),
    [selectedId],
  );
  const { data, loading, error, refetch } = useApi(fetcher);

  const updateMileage = useCallback(
    async (currentMileage) => {
      await api.patch(`/motorcycles/${data.motorcycle.id}`, { currentMileage });
      await refetch();
    },
    [data, refetch],
  );

  if (loading && !data) {
    return (
      <PageContent>
        <Spinner label="Loading your dashboard…" />
      </PageContent>
    );
  }

  if (error) {
    return (
      <PageContent>
        <ErrorState error={error} onRetry={refetch} page />
      </PageContent>
    );
  }

  const { motorcycles = [], motorcycle, reminders = [], summary } = data ?? {};

  // No bikes yet — the first thing a new account sees.
  if (!motorcycle) {
    return (
      <PageContent>
        {isMobile ? (
          <MobileHeader title="Dashboard" />
        ) : (
          <PageHeader title="Dashboard" />
        )}
        <EmptyState
          icon={Bike}
          title="No motorcycles yet"
          body="Add your bike to start tracking mileage and service reminders."
          action={
            <Button variant="primary" to="/motorcycles/new">
              Add motorcycle
            </Button>
          }
        />
      </PageContent>
    );
  }

  const selector = (
    <MotorcycleSelector
      motorcycles={motorcycles}
      selectedId={motorcycle.id}
      onChange={setSelectedId}
    />
  );

  return (
    <PageContent>
      {isMobile ? (
        // Log service sits in the header's action slot, top-right beside the
        // title; the bike selector gets the full width on the row below.
        <MobileHeader
          title="Dashboard"
          action={
            <Button variant="primary" compact to="/services/new">
              Log service
            </Button>
          }
        />
      ) : (
        <PageHeader
          title="Dashboard"
          actions={
            <>
              {selector}
              <Button variant="primary" to="/services/new">
                Log service
              </Button>
            </>
          }
        />
      )}

      {isMobile && <div className={styles.headerRow}>{selector}</div>}

      {/*
        Keyed on the bike + its mileage so the inline editor resets cleanly when
        either changes, instead of syncing local state in an effect.
      */}
      <MileageHero
        key={`${motorcycle.id}:${motorcycle.currentMileage}`}
        motorcycle={motorcycle}
        summary={summary}
        compact={isMobile}
        onUpdateMileage={updateMileage}
      />

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Maintenance reminders</h2>
          <p className={styles.sectionSub}>Overdue items shown first</p>
        </div>

        {reminders.length === 0 ? (
          <EmptyState
            icon={Bike}
            title="No service intervals yet"
            body={`Add intervals for your ${motorcycle.motorcycleType} to start getting reminders.`}
            action={
              <Button variant="primary" to={`/motorcycles/${motorcycle.id}/edit`}>
                Add intervals
              </Button>
            }
          />
        ) : (
          <ul className={styles.reminderGrid}>
            {reminders.map((reminder) => (
              <ReminderCard
                key={reminder.interval.id}
                interval={reminder.interval}
                derived={reminder}
              />
            ))}
          </ul>
        )}
      </section>
    </PageContent>
  );
}
