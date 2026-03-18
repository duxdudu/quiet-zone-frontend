'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { NoiseProvider, useNoise } from '../../providers';
import AppShell from '../../components/AppShell';
import RoomCard from '../../components/RoomCard';
import HeatMap from '../../components/HeatMap';
import RoomComparison from '../../components/RoomComparison';
import { getStatusMeta } from '../../lib/noise';

const ROOM_TYPES = ['all', 'dorm', 'study_hall', 'lab', 'common'];
const VIEWS = [
  { id: 'grid',       icon: '⊞', label: 'Grid' },
  { id: 'heatmap',    icon: '🗺', label: 'Heat Map' },
  { id: 'comparison', icon: '📊', label: 'Compare' },
];

function BuildingRooms({ initialData, error }) {
  const { noiseMap, alerts, connected } = useNoise();
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter,   setTypeFilter]   = useState('all');
  const [floorFilter,  setFloorFilter]  = useState('all');
  const [search,       setSearch]       = useState('');
  const [sortBy,       setSortBy]       = useState('room');
  const [view,         setView]         = useState('grid');

  const building = initialData?.building;
  const rooms    = initialData?.rooms || [];

  const floors = useMemo(() => [...new Set(rooms.map(r => r.floor))].sort(), [rooms]);

  const enrichedRooms = useMemo(() =>
    rooms.map(room => {
      const key  = `${building?.name}|${room.room_number}`;
      const live = noiseMap[key] || null;
      return { ...room, _live: live };
    }),
    [rooms, noiseMap, building]
  );

  const counts = useMemo(() => {
    const c = { quiet: 0, moderate: 0, loud: 0, critical: 0 };
    enrichedRooms.forEach(r => { c[r._live?.status ?? r.status ?? 'quiet']++; });
    return c;
  }, [enrichedRooms]);

  const displayed = useMemo(() => {
    let list = enrichedRooms;
    if (statusFilter !== 'all') list = list.filter(r => (r._live?.status ?? r.status ?? 'quiet') === statusFilter);
    if (typeFilter   !== 'all') list = list.filter(r => r.type === typeFilter);
    if (floorFilter  !== 'all') list = list.filter(r => String(r.floor) === floorFilter);
    if (search.trim())          list = list.filter(r => r.room_number.includes(search) || r.type?.includes(search));
    if (sortBy === 'noise_asc')  list = [...list].sort((a, b) => (a._live?.noise_level ?? 0) - (b._live?.noise_level ?? 0));
    if (sortBy === 'noise_desc') list = [...list].sort((a, b) => (b._live?.noise_level ?? 0) - (a._live?.noise_level ?? 0));
    if (sortBy === 'room')       list = [...list].sort((a, b) => a.room_number.localeCompare(b.room_number));
    if (sortBy === 'floor')      list = [...list].sort((a, b) => a.floor - b.floor);
    return list;
  }, [enrichedRooms, statusFilter, typeFilter, floorFilter, search, sortBy]);

  const activeFilters = [statusFilter, typeFilter, floorFilter].filter(f => f !== 'all').length + (search ? 1 : 0);

  return (
    <AppShell connected={connected} alerts={alerts} noiseMap={noiseMap}>
      <div className="max-w-7xl mx-auto">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
          <Link href="/" className="hover:underline" style={{ color: 'var(--text-muted)' }}>Dashboard</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-primary)' }}>{building?.name || 'Building'}</span>
        </div>

        {/* Building header */}
        <div className="rounded-2xl border p-6 mb-6" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>{building?.name}</h1>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{building?.location} · {building?.floors} floors · {rooms.length} rooms</p>
            </div>
            {/* View toggle */}
            <div className="flex gap-1 p-1 rounded-xl border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
              {VIEWS.map(v => (
                <button key={v.id} onClick={() => setView(v.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    view === v.id ? 'bg-white dark:bg-slate-700 shadow-sm' : 'hover:bg-white/50 dark:hover:bg-slate-700/50'
                  }`}
                  style={{ color: view === v.id ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  <span>{v.icon}</span>
                  <span className="hidden sm:inline">{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Status summary — clickable */}
          <div className="grid grid-cols-4 gap-3 mt-5">
            {['quiet','moderate','loud','critical'].map(s => {
              const meta   = getStatusMeta(s);
              const active = statusFilter === s;
              return (
                <button key={s} onClick={() => setStatusFilter(active ? 'all' : s)}
                  className={`rounded-xl p-3 border text-left transition-all ${active ? `${meta.tailwind} ring-2 ring-current/30` : ''}`}
                  style={!active ? { backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' } : {}}>
                  <p className="text-xl font-bold" style={{ color: active ? undefined : 'var(--text-primary)' }}>{counts[s]}</p>
                  <p className="text-xs mt-0.5" style={{ color: active ? undefined : 'var(--text-muted)' }}>{meta.emoji} {meta.label}</p>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/8 p-4 mb-6 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Views */}
        {view === 'heatmap' && <HeatMap rooms={enrichedRooms} noiseMap={noiseMap} buildingName={building?.name} />}
        {view === 'comparison' && <RoomComparison rooms={enrichedRooms} noiseMap={noiseMap} buildingName={building?.name} />}

        {view === 'grid' && (
          <>
            {/* Filter toolbar */}
            <div className="rounded-2xl border p-4 mb-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
              <div className="flex flex-col sm:flex-row gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input type="text" placeholder="Search room number or type..."
                    value={search} onChange={e => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
                </div>

                {/* Floor filter */}
                <select value={floorFilter} onChange={e => setFloorFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
                  <option value="all">All floors</option>
                  {floors.map(f => <option key={f} value={String(f)}>Floor {f}</option>)}
                </select>

                {/* Room type filter */}
                <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
                  {ROOM_TYPES.map(t => <option key={t} value={t}>{t === 'all' ? 'All types' : t.replace('_', ' ')}</option>)}
                </select>

                {/* Sort */}
                <select value={sortBy} onChange={e => setSortBy(e.target.value)}
                  className="px-3 py-2 rounded-xl border text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
                  <option value="room">Sort: Room #</option>
                  <option value="floor">Sort: Floor</option>
                  <option value="noise_asc">Sort: Quietest first</option>
                  <option value="noise_desc">Sort: Loudest first</option>
                </select>

                {/* Clear */}
                {activeFilters > 0 && (
                  <button onClick={() => { setStatusFilter('all'); setTypeFilter('all'); setFloorFilter('all'); setSearch(''); setSortBy('room'); }}
                    className="px-3 py-2 rounded-xl border text-sm font-medium text-red-500 border-red-500/30 bg-red-500/8 hover:bg-red-500/15 transition-all whitespace-nowrap">
                    Clear ({activeFilters})
                  </button>
                )}
              </div>
            </div>

            {/* Results count */}
            <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
              Showing {displayed.length} of {enrichedRooms.length} rooms
            </p>

            {displayed.length === 0 ? (
              <div className="text-center py-16 rounded-2xl border" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No rooms match your filters.</p>
                <button onClick={() => { setStatusFilter('all'); setTypeFilter('all'); setFloorFilter('all'); setSearch(''); }}
                  className="mt-2 text-sm text-blue-500 hover:underline">Clear filters</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {displayed.map(room => <RoomCard key={room._id} room={room} liveData={room._live} />)}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function BuildingClient({ initialData, initialStatuses, initialAlerts, error }) {
  return (
    <NoiseProvider initialStatuses={initialStatuses} initialAlerts={initialAlerts}>
      <BuildingRooms initialData={initialData} error={error} />
    </NoiseProvider>
  );
}
