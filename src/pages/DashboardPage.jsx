import { useState } from 'react';
import { Bike } from 'lucide-react';
import Button from '../components/ui/Button/Button';
import EmptyState from '../components/ui/EmptyState/EmptyState';
import MileageHero from '../components/domain/MileageHero/MileageHero';
import MotorcycleSelector from '../components/domain/MotorcycleSelector/MotorcycleSelector';
import ReminderCard from '../components/domain/ReminderCard/ReminderCard';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { buildReminders, summariseReminders } from '../lib/maintenance';
import {
  getIntervalsForMotorcycle,
  motorcycles,
} from '../mocks/data';
import styles from './DashboardPage.module.css';

/*
 * Screen 7 · Dashboard (artboards L7773 / L8597 / L9294).
 *
 * Every figure on this page is derived by lib/maintenance from the raw
 * ServiceInterval + Motorcycle records — nothing is a stored display string.
 */
export default function DashboardPage() {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === 'mobile';
  const [selectedId, setSelectedId] = useState(motorcycles[0]?.id);

  const motorcycle =
    motorcycles.find((m) => m.id === selectedId) ?? motorcycles[0];

  const reminders = motorcycle
    ? buildReminders(getIntervalsForMotorcycle(motorcycle.id), motorcycle)
    : [];
  const summary = summariseReminders(reminders);

  // The Dashboard depends on there being at least one bike.
  if (!motorcycle) {
    return (
      <PageContent>
        {isMobile && <MobileHeader title="Dashboard" />}
        <EmptyState
          icon={Bike}
          title="No motorcycles yet"
          body="Add your bike to start tracking mileage and service reminders."
          action={
            <Button variant="primary" to="/motorcycles">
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
        <MobileHeader title="Dashboard" />
      ) : (
        <PageHeader
          title="Dashboard"
          actions={
            <>
              {selector}
              <Button variant="secondary" brandLabel>
                Update mileage
              </Button>
              <Button variant="primary" to="/services/new">
                Log service
              </Button>
            </>
          }
        />
      )}

      {isMobile && (
        <div className={styles.headerRow}>
          {selector}
          <div className={styles.headerActions}>
            <Button variant="primary" compact to="/services/new">
              Log service
            </Button>
          </div>
        </div>
      )}

      <MileageHero
        motorcycle={motorcycle}
        summary={summary}
        action={
          isMobile ? (
            <Button variant="secondary" brandLabel compact>
              Update mileage
            </Button>
          ) : null
        }
      />

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Maintenance reminders</h2>
          <p className={styles.sectionSub}>Overdue items shown first</p>
        </div>

        {/*
          The export drew no empty state for this list — this reuses the one
          designed empty-state recipe (Workshops Mobile, L4812).
        */}
        {reminders.length === 0 ? (
          <EmptyState
            icon={Bike}
            title="No service intervals yet"
            body={`Add intervals for your ${motorcycle.motorcycleType} to start getting reminders.`}
            action={
              <Button
                variant="primary"
                to={`/motorcycles/${motorcycle.id}/edit`}
              >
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
