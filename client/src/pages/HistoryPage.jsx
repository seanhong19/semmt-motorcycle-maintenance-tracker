import { useCallback, useState } from 'react';
import { History, Plus } from 'lucide-react';
import { Outlet, useMatch, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import EmptyState from '../components/ui/EmptyState/EmptyState';
import ErrorState from '../components/ui/ErrorState/ErrorState';
import IconButton from '../components/ui/IconButton/IconButton';
import Spinner from '../components/ui/Spinner/Spinner';
import { SelectField } from '../components/ui/Field/Field';
import ServiceDetail from '../components/domain/ServiceDetail/ServiceDetail';
import ServiceHistoryCard from '../components/domain/ServiceHistoryCard/ServiceHistoryCard';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import useApi from '../hooks/useApi';
import api from '../lib/api';
import styles from './HistoryPage.module.css';

/** Odometer delta is derived, not stored — km since the previous visit. */
function odometerDelta(services, service) {
  const sameBike = services.filter((s) => s.motorcycleId === service.motorcycleId);
  const index = sameBike.findIndex((s) => s.id === service.id);
  const previous = sameBike[index + 1];
  return previous ? service.serviceMileage - previous.serviceMileage : null;
}

/*
 * Screen 6 · History — backed by GET /api/services.
 *
 * The visit list scrolls independently of the page (PageContent `fill`), so a
 * long history doesn't push the header and detail pane off screen.
 *
 * The design never gave TABLET a detail pane; it reuses the mobile full-screen
 * detail rather than leaving tablet with no way to open a record.
 */
export default function HistoryPage() {
  const breakpoint = useBreakpoint();
  const match = useMatch('/history/:id');
  const navigate = useNavigate();
  const isDesktop = breakpoint === 'desktop';
  const [bikeFilter, setBikeFilter] = useState('');

  const servicesFetcher = useCallback(
    () => api.get(`/services${bikeFilter ? `?motorcycleId=${bikeFilter}` : ''}`),
    [bikeFilter],
  );
  const { data, loading, error, refetch } = useApi(servicesFetcher);

  const bikesFetcher = useCallback(() => api.get('/motorcycles'), []);
  const { data: motorcycles } = useApi(bikesFetcher);

  const services = data ?? [];

  // Below desktop the detail view takes over the whole screen.
  if (!isDesktop && match) return <Outlet context={{ refetch }} />;

  const count = services.length;
  /*
   * Nothing is selected until a card is clicked — the detail pane starts on its
   * placeholder rather than auto-opening the first record.
   */
  const selectedId = match?.params.id ?? null;
  const selected = selectedId ? services.find((s) => s.id === selectedId) : null;

  const filter = motorcycles?.length > 1 && (
    <div className={styles.filterRow}>
      <SelectField
        placeholder="All motorcycles"
        value={bikeFilter}
        onChange={(e) => setBikeFilter(e.target.value)}
        options={motorcycles.map((m) => ({
          value: m.id,
          label: `${m.motorcycleType} · ${m.plateNumber}`,
        }))}
      />
    </div>
  );

  return (
    <>
      <PageContent fill={count > 0}>
        {breakpoint === 'mobile' ? (
          <MobileHeader
            title="Service history"
            subtitle={loading ? 'Loading…' : `${count} ${count === 1 ? 'visit' : 'visits'}`}
            action={
              <IconButton variant="primary" label="Log service" to="/services/new">
                <Plus size={20} aria-hidden="true" />
              </IconButton>
            }
          />
        ) : (
          <PageHeader
            title="Service history"
            subtitle={loading ? 'Loading…' : `${count} ${count === 1 ? 'visit' : 'visits'}`}
            actions={
              <Button variant="primary" to="/services/new">
                Log service
              </Button>
            }
          />
        )}

        {filter}

        {error && <ErrorState error={error} onRetry={refetch} />}

        {loading && !data && <Spinner label="Loading service history…" />}

        {!loading && !error && count === 0 && (
          <EmptyState
            icon={History}
            title="No service records yet"
            body="Log your first workshop visit to start building a history."
            action={
              <Button variant="primary" to="/services/new">
                Log service
              </Button>
            }
          />
        )}

        {count > 0 && (
          <ul className={styles.list}>
            {services.map((service) => (
              <ServiceHistoryCard
                key={service.id}
                service={service}
                to={`/history/${service.id}`}
                selected={isDesktop && service.id === selectedId}
              />
            ))}
          </ul>
        )}
      </PageContent>

      {/*
        The pane only exists while a record is selected — no empty placeholder
        reserving 400px. With nothing selected the list gets the full width.
      */}
      {selected && (
        <aside className={styles.detailPane} aria-label="Service record">
          <ServiceDetail
            service={selected}
            odometerDelta={odometerDelta(services, selected)}
            onChanged={refetch}
            // Back to /history, which deselects the card and closes the pane.
            // `replace` keeps Back from stepping through every record browsed.
            onClose={() => navigate('/history', { replace: true })}
          />
        </aside>
      )}
    </>
  );
}
