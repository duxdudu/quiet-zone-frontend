import { fetchAlerts, fetchRoomStatuses } from '../lib/api';
import AlertsClient from './AlertsClient';

export const dynamic = 'force-dynamic';

export default async function AlertsPage() {
  let alerts = [], statuses = [], error = null;
  try {
    [alerts, statuses] = await Promise.all([
      fetchAlerts(false),
      fetchRoomStatuses(),
    ]);
  } catch (e) {
    error = e.message;
  }
  return (
    <AlertsClient
      initialAlerts={alerts}
      initialStatuses={statuses}
      error={error}
    />
  );
}
