import { History, Plus } from 'lucide-react';
import { Outlet, useMatch } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import EmptyState from '../components/ui/EmptyState/EmptyState';
import IconButton from '../components/ui/IconButton/IconButton';
import ServiceDetail from '../components/domain/ServiceDetail/ServiceDetail';
import ServiceHistoryCard from '../components/domain/ServiceHistoryCard/ServiceHistoryCard';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { getOdometerDelta, getServiceById, services } from '../mocks/data';
import styles from './HistoryPage.module.css';

/*
 * Screen 6 · History (artboards L6348 desktop / L6945 tablet /
 * L7225 mobile list / L7558 mobile detail).
 *
 * ⚠ The export designed a detail pane for desktop and a full-screen detail for
 * mobile, but gave TABLET the list only — with no way to view a record. Rather
 * than leave tablet broken, it reuses the mobile full-screen detail. Flagged in
 * the report as a design gap needing a real tablet treatment.
 */
export default function HistoryPage() {
  const breakpoint = useBreakpoint();
  const match = useMatch('/history/:id');
  const isDesktop = breakpoint === 'desktop';

  // Below desktop, the detail view takes over the whole screen.
  if (!isDesktop && match) return <Outlet />;

  const count = services.length;
  // Desktop mirrors the export, which draws the first record pre-selected.
  const selectedId = match?.params.id ?? services[0]?.id;
  const selected = getServiceById(selectedId);

  return (
    <>
      <PageContent>
        {breakpoint === 'mobile' ? (
          <MobileHeader
            title="Service history"
            subtitle={`${count} ${count === 1 ? 'visit' : 'visits'}`}
            action={
              <IconButton
                variant="primary"
                label="Log service"
                to="/services/new"
              >
                <Plus size={20} aria-hidden="true" />
              </IconButton>
            }
          />
        ) : (
          <PageHeader
            title="Service history"
            subtitle={`${count} ${count === 1 ? 'visit' : 'visits'}`}
            actions={
              <Button variant="primary" to="/services/new">
                Log service
              </Button>
            }
          />
        )}

        {/*
          The export drew no empty state for History — reuses the shared recipe.
        */}
        {count === 0 ? (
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
        ) : (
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

      <aside className={styles.detailPane} aria-label="Service record">
        {selected ? (
          <ServiceDetail
            service={selected}
            odometerDelta={getOdometerDelta(selected)}
          />
        ) : (
          <p className={styles.placeholder}>
            Select a service record to see its details.
          </p>
        )}
      </aside>
    </>
  );
}
