'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { NoiseProvider, useNoise } from '../providers';
import AppShell from '../components/AppShell';
import { getStatusMeta } from '../lib/noise';

function BuildingStatusBar({ counts, total }) {
  if (!total) return null;
  const segments = [
    { key: 'quiet',    color: 'bg-green-500' },
    { key: 'moderate', color: 'bg-yellow-500' },
    { key: 'loud',     color: 'bg-orange-500' },
    { key: 'critical', color: 'bg-red-500' },
  ];
  return (
    <div className="flex h-1.5 rounded-full overflow-hidden gap-px mt-3">
      {segments.map(({ key, color }) => {
        const pct = ((counts[key] || 0) / total) * 100;
        if (!pct) return null;
        return <div key={key} className={`${color} transition-all duration-500`} style={{ width: `${pct}%` }} />;
      })}
    </div>
  );
}

function BuildingListCard({ building }) {
  const meta = getStatusMeta(building.worstStatus || 'quiet');
  const counts = building._counts || { quiet: 0, moderate: 0, loud: 0, critical: 0 };
  const total  = Object.values(counts).reduce((s, v) => s + v, 0);

  return (
    <Link href={`/buildings/${building._id}`}
      className="block rounded-2xl border p-5 transition-all hover:shadow-lg hover:-translate-y-0.5 group"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h2 className="font-bold text-base truncate group-hover:text-blue-500 transition-colors" style={{ color: 'var(--text-primary)' }}>
            {building.name}
          </h2>
          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
            {building.location} · {building.floors} floors
          </p>
        </div>
        <span className={`shrink-0 text-xs px-2.5 py-1 rounded-full border font-medium ${meta.tailwind}`}>
          {meta.emoji} {meta.label}
        </span>
      </div>

      {/* Room counts */}
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { key: 'quiet',    label: '🟢', color: 'text-green-600 dark:text-green-400' },
          { key: 'moderate', label: '🟡', color: 'text-yellow-600 dark:text-yellow-400' },
          { key: 'loud',     label: '🟠', color: 'text-orange-600 dark:text-orange-400' },
          { key: 'critical', label: '🔴', color: 'text-red-600 dark:text-red-400' },
        ].map(({ key, label, color }) => (
          <div key={key} className="rounded-xl py-2" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <p className={`text-lg font-bold ${color}`}>{counts[key] || 0}</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{label}</p>
          </div>
        ))}
      </div>

      <BuildingStatusBar counts={counts} total={total} />

      {building.avgNoise != null && (
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
          Avg noise: <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {Math.round((building.avgNoise / 120) * 100)}%
          </span>
        </p>
      )}
    </Link>
  );
}

function BuildingsList({ initialBuildings, error }) {
  const { noiseMap, alerts, connected } = useNoise();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const enriched = useMemo(() => initialBuildings.map(b => {
    const keys = Object.keys(noiseMap).filter(k => k.startsWith(`${b.name}|`));
    if (!keys.length) return { ...b, _counts: { quiet: 0, moderate: 0, loud: 0, critical: 0 } };
    const counts = { quiet: 0, moderate: 0, loud: 0, critical: 0 };
    keys.forEach(k => { const s = noiseMap[k].status; if (counts[s] !== undefined) counts[s]++; });
    const worst   = ['critical','loud','moderate','quiet'].find(s => counts[s] > 0) || 'quiet';
    const avgNoise = Math.round(keys.reduce((s, k) => s + noiseMap[k].noise_level, 0) / keys.length);
    return { ...b, worstStatus: worst, avgNoise, _counts: counts };
  }), [initialBuildings, noiseMap]);

  const displayed = useMemo(() => {
    let list = filter === 'all' ? enriched : enriched.filter(b => (b.worstStatus || 'quiet') === filter);
    if (search.trim()) list = list.filter(b =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.location?.toLowerCase().includes(search.toLowerCase())
    );
    return list;
  }, [enriched, filter, search]);

  const filterCounts = useMemo(() => {
    const c = { quiet: 0, moderate: 0, loud: 0, critical: 0 };
    enriched.forEach(b => { c[b.worstStatus || 'quiet']++; });
    return c;
  }, [enriched]);

  return (
    <AppShell connected={connected} alerts={alerts} noiseMap={noiseMap}>
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Buildings</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {initialBuildings.length} buildings monitored · click to view rooms
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" placeholder="Search buildings..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap mb-5">
        <button onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${filter === 'all' ? 'bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 border-transparent' : 'border-[var(--border)] hover:bg-[var(--bg-secondary)]'}`}
          style={filter !== 'all' ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' } : {}}>
          All <span className="opacity-60">({enriched.length})</span>
        </button>
        {['quiet','moderate','loud','critical'].map(f => {
          const meta = getStatusMeta(f);
          const active = filter === f;
          return (
            <button key={f} onClick={() => setFilter(f)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all ${active ? `${meta.tailwind} border-current` : 'border-[var(--border)] hover:bg-[var(--bg-secondary)]'}`}
              style={!active ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' } : {}}>
              <span className={`w-2 h-2 rounded-full ${active ? meta.dot : 'bg-slate-400'}`} />
              {meta.label} <span className="opacity-60">({filterCounts[f] || 0})</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 p-4 mb-4 text-sm text-red-600 dark:text-red-400" style={{ backgroundColor: 'rgba(239,68,68,0.06)' }}>
          {error}
        </div>
      )}

      {displayed.length === 0 ? (
        <div className="text-center py-20 rounded-2xl border" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}>
          <p className="text-3xl mb-3">🏗</p>
          <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>No buildings found</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Run <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-xs">npm run seed</code> in the backend.</p>
        </div>
      ) : (
        <>
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>Showing {displayed.length} of {enriched.length} buildings</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayed.map(b => <BuildingListCard key={b._id} building={b} />)}
          </div>
        </>
      )}
    </AppShell>
  );
}

export default function BuildingsListClient({ initialBuildings, initialStatuses, initialAlerts, error }) {
  return (
    <NoiseProvider initialStatuses={initialStatuses} initialAlerts={initialAlerts}>
      <BuildingsList initialBuildings={initialBuildings} error={error} />
    </NoiseProvider>
  );
}
