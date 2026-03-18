import { fetchBuildings, fetchRoomStatuses, fetchAlerts } from './lib/api';
import DashboardClient from './DashboardClient';

export const revalidate = 0;

export default async function HomePage() {
  let buildings = [];
  let initialStatuses = [];
  let initialAlerts = [];
  let error = null;

  // Fetch buildings first — this is the critical one for rendering
  try {
    buildings = await fetchBuildings();
  } catch (e) {
    error = e.message;
  }

  // These are non-critical — fail silently, WS will hydrate them
  try {
    [initialStatuses, initialAlerts] = await Promise.all([
      fetchRoomStatuses(),
      fetchAlerts(false),
    ]);
  } catch (_) {}

  return (
    <DashboardClient
      initialBuildings={buildings}
      initialStatuses={initialStatuses}
      initialAlerts={initialAlerts}
      error={error}
    />
  );
}
