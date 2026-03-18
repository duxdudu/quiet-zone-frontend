import { fetchBuildings, fetchRoomStatuses, fetchAlerts } from '../lib/api';
import BuildingsListClient from './BuildingsListClient';

export const dynamic = 'force-dynamic';

export default async function BuildingsPage() {
  let buildings = [], statuses = [], alerts = [], error = null;
  try {
    [buildings, statuses, alerts] = await Promise.all([
      fetchBuildings(),
      fetchRoomStatuses(),
      fetchAlerts(),
    ]);
  } catch (e) {
    error = e.message;
  }
  return (
    <BuildingsListClient
      initialBuildings={buildings}
      initialStatuses={statuses}
      initialAlerts={alerts}
      error={error}
    />
  );
}
