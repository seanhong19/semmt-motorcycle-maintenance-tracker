import { Plus, Store } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import EmptyState from '../components/ui/EmptyState/EmptyState';
import IconButton from '../components/ui/IconButton/IconButton';
import WorkshopCard from '../components/domain/WorkshopCard/WorkshopCard';
import MobileHeader from '../components/layout/MobileHeader/MobileHeader';
import PageContent from '../components/layout/PageContent/PageContent';
import PageHeader from '../components/layout/PageHeader/PageHeader';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { workshops } from '../mocks/data';
import styles from './ListPage.module.css';

/*
 * Screen 4 · Workshops (artboards L3454 desktop / L2797 tablet /
 * L4254 mobile list / L4812 mobile EMPTY / L3320 mobile edit).
 *
 * This is the one screen the export gave an empty state — its copy and recipe
 * are the source for the shared EmptyState component used across the app.
 */
export default function WorkshopsPage() {
  const breakpoint = useBreakpoint();
  const { pathname } = useLocation();
  const isMobile = breakpoint === 'mobile';
  const panelOpen = pathname !== '/workshops';

  if (isMobile && panelOpen) return <Outlet />;

  const count = workshops.length;

  return (
    <>
      <PageContent>
        {isMobile ? (
          <MobileHeader
            title="Workshops"
            subtitle="Your saved kedai motor"
            action={
              <IconButton variant="primary" label="Add workshop">
                <Plus size={20} aria-hidden="true" />
              </IconButton>
            }
          />
        ) : (
          <PageHeader
            title="Workshops"
            subtitle={`Your saved kedai motor · ${count} ${
              count === 1 ? 'shop' : 'shops'
            }`}
            actions={<Button variant="primary">Add workshop</Button>}
          />
        )}

        {count === 0 ? (
          /* Copy lifted verbatim from the exported empty state (L4847). */
          <EmptyState
            icon={Store}
            title="No workshops yet"
            body="Add the shop you use so you can log services faster."
            action={<Button variant="primary">Add workshop</Button>}
          />
        ) : (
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

      <Outlet />
    </>
  );
}
