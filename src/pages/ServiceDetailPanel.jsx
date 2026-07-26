import { useParams } from 'react-router-dom';
import ServiceDetail from '../components/domain/ServiceDetail/ServiceDetail';
import MobileAppBar from '../components/layout/MobileAppBar/MobileAppBar';
import PageContent from '../components/layout/PageContent/PageContent';
import { getOdometerDelta, getServiceById } from '../mocks/data';
import styles from './HistoryPage.module.css';

/*
 * Mobile (and tablet) service record — artboard L7558.
 * On desktop the same ServiceDetail renders inside HistoryPage's right pane.
 */
export default function ServiceDetailPanel() {
  const { id } = useParams();
  const service = getServiceById(id);

  return (
    <div className={styles.mobilePage}>
      <MobileAppBar title="Service record" backTo="/history" />
      <PageContent narrow>
        {service ? (
          <ServiceDetail
            service={service}
            odometerDelta={getOdometerDelta(service)}
          />
        ) : (
          <p className={styles.placeholder}>
            That service record no longer exists.
          </p>
        )}
      </PageContent>
    </div>
  );
}
