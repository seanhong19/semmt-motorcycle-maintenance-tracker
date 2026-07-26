import { Bike, Plus } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import EmptyState from '../components/ui/EmptyState/EmptyState';
import IconButton from '../components/ui/IconButton/IconButton';
import MotorcycleCard from '../components/domain/MotorcycleCard/MotorcycleCard';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { motorcycles } from '../mocks/data';
import styles from './ListPage.module.css';

/*
 * Screen 2 · Motorcycles (artboards L1849 desktop / L594 tablet /
 * L1009 mobile list / L1459 mobile edit).
 *
 * On desktop the edit panel is a 400px right rail rendered beside this list.
 * On mobile it replaces the list entirely, matching artboard L1459.
 */
export default function MotorcyclesPage() {
  const breakpoint = useBreakpoint();
  const { pathname } = useLocation();
  const isMobile = breakpoint === 'mobile';
  const panelOpen = pathname !== '/motorcycles';

  // Mobile: the edit panel IS the page.
  if (isMobile && panelOpen) return <Outlet />;

  const count = motorcycles.length;

  return (
    <>
      <PageContent>
        {isMobile ? (
          <MobileHeader
            title="Motorcycles"
            subtitle={`${count} ${count === 1 ? 'bike' : 'bikes'} in your garage`}
            action={
              <IconButton variant="primary" label="Add motorcycle">
                <Plus size={20} aria-hidden="true" />
              </IconButton>
            }
          />
        ) : (
          <PageHeader
            title="Motorcycles"
            subtitle={`${count} ${count === 1 ? 'bike' : 'bikes'} in your garage`}
            actions={<Button variant="primary">Add motorcycle</Button>}
          />
        )}

        {/*
          The export drew no empty state for Motorcycles — this reuses the one
          designed recipe (Workshops Mobile, L4812).
        */}
        {count === 0 ? (
          <EmptyState
            icon={Bike}
            title="No motorcycles yet"
            body="Add your bike so you can track its mileage and service intervals."
            action={<Button variant="primary">Add motorcycle</Button>}
          />
        ) : (
          <ul className={styles.grid}>
            {motorcycles.map((motorcycle) => (
              <MotorcycleCard
                key={motorcycle.id}
                motorcycle={motorcycle}
                editTo={`/motorcycles/${motorcycle.id}/edit`}
              />
            ))}
          </ul>
        )}
      </PageContent>

      <Outlet />
    </>
  );
}
