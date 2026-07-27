import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ErrorState from '../components/ui/ErrorState/ErrorState';
import Spinner from '../components/ui/Spinner/Spinner';
import ServiceDetail from '../components/domain/ServiceDetail/ServiceDetail';
import MobileAppBar from '../components/layout/MobileAppBar/MobileAppBar';
import PageContent from '../components/layout/PageContent/PageContent';
import useApi from '../hooks/useApi';
import api from '../lib/api';
import styles from './HistoryPage.module.css';

/*
 * Mobile + tablet service record. On desktop the same ServiceDetail renders
 * inside HistoryPage's right pane instead.
 */
export default function ServiceDetailPanel() {
  const { id } = useParams();
  const navigate = useNavigate();

  const fetcher = useCallback(() => api.get(`/services/${id}`), [id]);
  const { data: service, loading, error, refetch } = useApi(fetcher);

  // Odometer delta needs the sibling records, so fetch this bike's history.
  const siblingsFetcher = useCallback(
    () =>
      service
        ? api.get(`/services?motorcycleId=${service.motorcycleId}`)
        : Promise.resolve([]),
    [service],
  );
  const { data: siblings } = useApi(siblingsFetcher, { enabled: Boolean(service) });

  let delta = null;
  if (service && siblings?.length) {
    const index = siblings.findIndex((s) => s.id === service.id);
    const previous = siblings[index + 1];
    if (previous) delta = service.serviceMileage - previous.serviceMileage;
  }

  return (
    <div className={styles.mobilePage}>
      <MobileAppBar title="Service record" backTo="/history" />
      <PageContent narrow>
        {loading && !service && <Spinner label="Loading record…" />}
        {error && <ErrorState error={error} onRetry={refetch} />}
        {service && (
          <ServiceDetail
            service={service}
            odometerDelta={delta}
            onChanged={() => navigate('/history')}
          />
        )}
      </PageContent>
    </div>
  );
}
