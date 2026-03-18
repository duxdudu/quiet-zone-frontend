import { fetchStats, fetchRoomStatuses, fetchAlerts } from '../lib/api';
import StatisticsClient from './StatisticsClient';

export const dynamic = 'force-dynamic';

export default async function StatisticsPage() {
  let stats = null, statuses = [], alerts = [], error = null;
  try {
    [stats, statuses, alerts] = await Promise.all([
      fetchStats(7),
      fetchRoomStatuses(),
      fetchAlerts(),
    ]);
  } catch (e) {
    error = e.message;
  }
  return (
    <StatisticsClient
      initialStats={stats}
      initialStatuses={statuses}
      initialAlerts={alerts}
      error={error}
    />
  );
}
