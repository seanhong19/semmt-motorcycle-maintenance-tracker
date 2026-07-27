import { useCallback } from 'react';
import { Plus, Store } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import EmptyState from '../components/ui/EmptyState/EmptyState';
import ErrorState from '../components/ui/ErrorState/ErrorState';
import IconButton from '../components/ui/IconButton/IconButton';
import Spinner from '../components/ui/Spinner/Spinner';
import WorkshopCard from '../components/domain/WorkshopCard/WorkshopCard';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import useApi from '../hooks/useApi';
import api from '../lib/api';
import styles from './ListPage.module.css';

/*
 * Screen 4 · Workshops — backed by GET /api/workshops.
 * This is the one screen the design gave an empty state; its copy is the
 * source for the shared EmptyState used across the app.
 */
export default function WorkshopsPage() {
  const breakpoint = useBreakpoint();
  const { pathname } = useLocation();
  const isMobile = breakpoint === 'mobile';
  const panelOpen = pathname !== '/workshops';

  const fetcher = useCallback(() => api.get('/workshops'), []);
  const { data, loading, error, refetch } = useApi(fetcher);
  const workshops = data ?? [];

  if (isMobile && panelOpen) return <Outlet context={{ refetch, workshops }} />;

  const count = workshops.length;
  const noun = count === 1 ? 'shop' : 'shops';

  return (
    <>
      <PageContent>
        {isMobile ? (
          <MobileHeader
            title="Workshops"
            subtitle="Your saved kedai motor"
            action={
              <IconButton variant="primary" label="Add workshop" to="/workshops/new">
                <Plus size={20} aria-hidden="true" />
              </IconButton>
            }
          />
        ) : (
          <PageHeader
            title="Workshops"
            subtitle={
              loading ? 'Loading…' : `Your saved kedai motor · ${count} ${noun}`
            }
            actions={
              <Button variant="primary" to="/workshops/new">
                Add workshop
              </Button>
            }
          />
        )}

        {error && <ErrorState error={error} onRetry={refetch} />}

        {loading && !data && <Spinner label="Loading workshops…" />}

        {!loading && !error && count === 0 && (
          /* Copy lifted verbatim from the designed empty state. */
          <EmptyState
            icon={Store}
            title="No workshops yet"
            body="Add the shop you use so you can log services faster."
            action={
              <Button variant="primary" to="/workshops/new">
                Add workshop
              </Button>
            }
          />
        )}

        {count > 0 && (
          <ul className={styles.grid}>
            {workshops.map((workshop) => (
              <WorkshopCard
                key={workshop.id}
                workshop={workshop}
                editTo={`/workshops/${workshop.id}/edit`}
              />
            ))}
          </ul>
        )}
      </PageContent>

      <Outlet context={{ refetch, workshops }} />
    </>
  );
}
