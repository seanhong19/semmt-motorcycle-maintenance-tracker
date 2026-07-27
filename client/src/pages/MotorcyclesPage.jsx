import { useCallback } from 'react';
import { Bike, Plus } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import EmptyState from '../components/ui/EmptyState/EmptyState';
import ErrorState from '../components/ui/ErrorState/ErrorState';
import IconButton from '../components/ui/IconButton/IconButton';
import Spinner from '../components/ui/Spinner/Spinner';
import MotorcycleCard from '../components/domain/MotorcycleCard/MotorcycleCard';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import useApi from '../hooks/useApi';
import api from '../lib/api';
import styles from './ListPage.module.css';

/*
 * Screen 2 · Motorcycles — backed by GET /api/motorcycles.
 * Desktop shows the edit panel as a right rail; mobile replaces the list.
 */
export default function MotorcyclesPage() {
  const breakpoint = useBreakpoint();
  const { pathname } = useLocation();
  const isMobile = breakpoint === 'mobile';
  const panelOpen = pathname !== '/motorcycles';

  const fetcher = useCallback(() => api.get('/motorcycles'), []);
  const { data, loading, error, refetch } = useApi(fetcher);
  const motorcycles = data ?? [];

  // Mobile: the panel IS the page.
  if (isMobile && panelOpen) return <Outlet context={{ refetch, motorcycles }} />;

  const count = motorcycles.length;
  const noun = count === 1 ? 'bike' : 'bikes';

  return (
    <>
      <PageContent>
        {isMobile ? (
          <MobileHeader
            title="Motorcycles"
            subtitle={loading ? 'Loading…' : `${count} ${noun} in your garage`}
            action={
              <IconButton variant="primary" label="Add motorcycle" to="/motorcycles/new">
                <Plus size={20} aria-hidden="true" />
              </IconButton>
            }
          />
        ) : (
          <PageHeader
            title="Motorcycles"
            subtitle={loading ? 'Loading…' : `${count} ${noun} in your garage`}
            actions={
              <Button variant="primary" to="/motorcycles/new">
                Add motorcycle
              </Button>
            }
          />
        )}

        {error && <ErrorState error={error} onRetry={refetch} />}

        {loading && !data && <Spinner label="Loading your garage…" />}

        {!loading && !error && count === 0 && (
          <EmptyState
            icon={Bike}
            title="No motorcycles yet"
            body="Add your bike so you can track its mileage and service intervals."
            action={
              <Button variant="primary" to="/motorcycles/new">
                Add motorcycle
              </Button>
            }
          />
        )}

        {count > 0 && (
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

      <Outlet context={{ refetch, motorcycles }} />
    </>
  );
}
