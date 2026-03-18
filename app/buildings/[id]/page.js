import { fetchBuildingRooms, fetchRoomStatuses, fetchAlerts } from '../../lib/api';
import BuildingClient from './BuildingClient';

export const revalidate = 0;

export default async function BuildingPage({ params }) {
  let data = null;
  let initialStatuses = [];
  let initialAlerts = [];
  let error = null;

  try {
    data = await fetchBuildingRooms(params.id);
  } catch (e) {
    error = e.message;
  }

  try {
    [initialStatuses, initialAlerts] = await Promise.all([
      fetchRoomStatuses(),
      fetchAlerts(false),
    ]);
  } catch (_) {}

  return (
    <BuildingClient
      initialData={data}
      initialStatuses={initialStatuses}
      initialAlerts={initialAlerts}
      error={error}
      buildingId={params.id}
    />
  );
}
