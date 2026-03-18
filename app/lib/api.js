const BASE = process.env.NEXT_PUBLIC_API_URL || 'https://quiet-zone-backend-2.onrender.com/api';

export async function fetchBuildings() {
  const res = await fetch(`${BASE}/buildings`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch buildings');
  return res.json();
}

export async function fetchBuildingRooms(id) {
  const res = await fetch(`${BASE}/buildings/${id}/rooms`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch rooms');
  return res.json();
}

export async function fetchRoomStatuses() {
  const res = await fetch(`${BASE}/rooms/status`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch statuses');
  return res.json();
}

export async function fetchAlerts(resolved = false) {
  const res = await fetch(`${BASE}/alerts?resolved=${resolved}&limit=20`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch alerts');
  return res.json();
}

export async function fetchStats(days = 7) {
  const res = await fetch(`${BASE}/stats?days=${days}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}
