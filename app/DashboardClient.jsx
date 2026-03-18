'use client';
import { useState, useMemo } from 'react';
import { NoiseProvider, useNoise } from './providers';
import AppShell from './components/AppShell';
import BuildingCard from './components/BuildingCard';
import { getStatusMeta } from './lib/noise';

function StatCard({ label, value, sub, dotColor, icon }) {
  return (
    <div className="rounded-2xl border p-5 transition-all hover:shadow-md"
         style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</span>
        <span className="text-lg">{icon}</span>
      </div>
      <p className="text-3xl font-bold mb-0.5" style={{ color: 'var(--text-primary)' }}>{value}</p>
      {sub && (
        <div className="flex items-center gap-1.5 mt-1">
          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{sub}</p>
        </div>
      )}
    </div>
  );
}

function QuietestPanel({ noiseMap }) {
  const sorted = useMemo(() =>
    Object.entries(noiseMap)
      .map(([key, d]) => { const [b, r] = key.split('|'); return { building_name: b, room_number: r, ...d }; })
      .sort((a, b) => a.noise_level - b.noise_level),
    [noiseMap]
  );
  const quietRooms  = sorted.filter(r => r.status === 'quiet').slice(0, 5);
  const noQuiet     = sorted.length > 0 && quietRooms.length === 0;
  const leastNoisy  = sorted[0];

  return (
    <div className="rounded-2xl border p-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Best Study Spots Right Now</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Confirmed quiet rooms — live</p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20 font-medium">
          {quietRooms.length} quiet
        </span>
      </div>

      {sorted.length === 0 && (
        <div className="flex gap-2 flex-wrap">
          {[...Array(4)].map((_, i) => <div key={i} className="h-9 w-44 rounded-xl animate-pulse" style={{ backgroundColor: 'var(--bg-secondary)' }} />)}
        </div>
      )}

      {noQuiet && leastNoisy && (
        <div className="rounded-xl border border-amber-500/30 px-4 py-3 flex items-start gap-3" style={{ backgroundColor: 'rgba(245,158,11,0.06)' }}>
          <span className="text-amber-500 mt-0.5">⚠</span>
          <div>
            <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">No quiet zones campus-wide</p>
            <p className="text-xs mt-0.5 text-amber-600/70 dark:text-amber-400/70">
              Best option: <span className="font-bold">{leastNoisy.building_name} / Room {leastNoisy.room_number}</span> ({leastNoisy.status})
            </p>
          </div>
        </div>
      )}

      {quietRooms.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {quietRooms.map(r => (
            <div key={`${r.building_name}|${r.room_number}`}
                 className="flex items-center gap-2 rounded-xl px-3 py-2 border border-green-500/20"
                 style={{ backgroundColor: 'rgba(34,197,94,0.06)' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 dark:bg-green-400 animate-pulse" />
              <span className="text-sm font-medium text-green-700 dark:text-green-300">{r.building_name}</span>
              <span className="text-xs px-1.5 py-0.5 rounded-md font-mono" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
                Rm {r.room_number}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Dashboard({ initialBuildings, error }) {
  const { noiseMap, alerts, connected } = useNoise();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name');

  const buildingsWithLive = useMemo(() => initialBuildings.map(b => {
    const keys = Object.keys(noiseMap).filter(k => k.startsWith(`${b.name}|`));
    if (!keys.length) return b;
    const statuses = keys.map(k => noiseMap[k].status);
    const worst    = ['critical','loud','moderate','quiet'].find(s => statuses.includes(s)) || 'quiet';
    const avgNoise = Math.round(keys.reduce((s, k) => s + noiseMap[k].noise_level, 0) / keys.length);
    return { ...b, worstStatus: worst, avgNoise };
  }), [initialBuildings, noiseMap]);

  const roomCounts = useMemo(() => {
    const c = { quiet: 0, moderate: 0, loud: 0, critical: 0 };
    Object.values(noiseMap).forEach(d => { if (c[d.status] !== undefined) c[d.status]++; });
    return c;
  }, [noiseMap]);

  const buildingCounts = useMemo(() => {
    const c = { quiet: 0, moderate: 0, loud: 0, critical: 0 };
    buildingsWithLive.forEach(b => { c[b.worstStatus || 'quiet']++; });
    return c;
  }, [buildingsWithLive]);

  const totalRooms = Object.values(roomCounts).reduce((s, v) => s + v, 0);

  const displayed = useMemo(() => {
    let list = filter === 'all' ? buildingsWithLive : buildingsWithLive.filter(b => (b.worstStatus || 'quiet') === filter);
    if (search.trim()) list = list.filter(b => b.name.toLowerCase().includes(search.toLowerCase()) || b.location?.toLowerCase().includes(search.toLowerCase()));
    if (sortBy === 'noise')  list = [...list].sort((a, b) => (b.avgNoise || 0) - (a.avgNoise || 0));
    if (sortBy === 'status') { const r = { critical:3, loud:2, moderate:1, quiet:0 }; list = [...list].sort((a, b) => (r[b.worstStatus]||0) - (r[a.worstStatus]||0)); }
    if (sortBy === 'name')   list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [buildingsWithLive, filter, search, sortBy]);

  return (
    <AppShell connected={connected} alerts={alerts} noiseMap={noiseMap}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Campus Noise Dashboard</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Real-time IoT monitoring · sensors every 10s · categories switch every 30s</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Quiet Rooms"    value={roomCounts.quiet}    dotColor="#22c55e" sub={`${totalRooms > 0 ? Math.round(roomCounts.quiet/totalRooms*100) : 0}% of campus`}    icon="🟢" />
        <StatCard label="Moderate Rooms" value={roomCounts.moderate} dotColor="#eab308" sub={`${totalRooms > 0 ? Math.round(roomCounts.moderate/totalRooms*100) : 0}% of campus`} icon="🟡" />
        <StatCard label="Loud Rooms"     value={roomCounts.loud}     dotColor="#f97316" sub={`${totalRooms > 0 ? Math.round(roomCounts.loud/totalRooms*100) : 0}% of campus`}     icon="🟠" />
        <StatCard label="Critical Rooms" value={roomCounts.critical} dotColor="#ef4444" sub={`${totalRooms > 0 ? Math.round(roomCounts.critical/totalRooms*100) : 0}% of campus`} icon="🔴" />
      </div>

      {/* Quietest panel */}
      <div className="mb-6"><QuietestPanel noiseMap={noiseMap} /></div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" placeholder="Search buildings..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          className="px-3 py-2.5 rounded-xl border text-sm focus:outline-none"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
          <option value="name">Sort: Name</option>
          <option value="noise">Sort: Noisiest first</option>
          <option value="status">Sort: Worst status</option>
        </select>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap mb-5">
        <button onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${filter === 'all' ? 'bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 border-transparent' : 'border-[var(--border)] hover:bg-[var(--bg-secondary)]'}`}
          style={filter !== 'all' ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' } : {}}>
          All <span className="opacity-60">({buildingsWithLive.length})</span>
        </button>
        {['quiet','moderate','loud','critical'].map(f => {
          const meta = getStatusMeta(f);
          const active = filter === f;
          return (
            <button key={f} onClick={() => setFilter(f)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all ${active ? `${meta.tailwind} border-current` : 'border-[var(--border)] hover:bg-[var(--bg-secondary)]'}`}
              style={!active ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' } : {}}>
              <span className={`w-2 h-2 rounded-full ${active ? meta.dot : 'bg-slate-400'}`} />
              {meta.label} <span className="opacity-60">({buildingCounts[f] || 0})</span>
            </button>
          );
        })}
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-2xl border border-red-500/30 p-5 mb-6" style={{ backgroundColor: 'rgba(239,68,68,0.06)' }}>
          <p className="font-semibold text-red-600 dark:text-red-400 mb-1">⚠ Cannot reach the backend</p>
          <p className="text-sm text-red-600/70 dark:text-red-400/70 mb-3">{error}</p>
          <button onClick={() => window.location.reload()} className="text-sm px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-600 dark:text-red-400 transition-all font-medium">Retry</button>
        </div>
      )}

      {/* Empty */}
      {!error && displayed.length === 0 && initialBuildings.length === 0 && (
        <div className="text-center py-24 rounded-2xl border" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}>
          <div className="text-4xl mb-3">🏗</div>
          <p className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>No buildings found</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Run <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-xs">npm run seed</code> in the backend.</p>
        </div>
      )}

      {/* Grid */}
      {displayed.length > 0 && (
        <>
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>Showing {displayed.length} of {buildingsWithLive.length} buildings</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayed.map(b => <BuildingCard key={b._id} building={b} liveStatus={b.worstStatus} />)}
          </div>
        </>
      )}
    </AppShell>
  );
}

export default function DashboardClient({ initialBuildings, initialStatuses, initialAlerts, error }) {
  return (
    <NoiseProvider initialStatuses={initialStatuses} initialAlerts={initialAlerts}>
      <Dashboard initialBuildings={initialBuildings} error={error} />
    </NoiseProvider>
  );
}
