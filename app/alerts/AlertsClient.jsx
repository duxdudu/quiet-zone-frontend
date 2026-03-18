'use client';
import { useState, useMemo } from 'react';
import { NoiseProvider, useNoise } from '../providers';
import AppShell from '../components/AppShell';
import { getStatusMeta } from '../lib/noise';

function timeAgo(ts) {
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function AlertRow({ alert }) {
  const meta = getStatusMeta(alert.status || 'loud');
  const rec  = alert.recommendation;
  return (
    <div className="rounded-2xl border p-4 transition-all hover:shadow-md"
         style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className={`mt-0.5 text-lg shrink-0`}>{meta.emoji}</span>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
              {alert.building_name} — Room {alert.room_number}
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {alert.message || `Noise level: ${alert.noise_level} dB`}
            </p>
            {/* Recommendation */}
            {rec && (
              <div className={`mt-2 inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium border ${
                rec.confirmed
                  ? 'border-green-500/30 text-green-700 dark:text-green-300'
                  : 'border-amber-500/30 text-amber-700 dark:text-amber-300'
              }`}
              style={{ backgroundColor: rec.confirmed ? 'rgba(34,197,94,0.06)' : 'rgba(245,158,11,0.06)' }}>
                <span>{rec.confirmed ? '✅' : '💡'}</span>
                <span>
                  {rec.confirmed ? 'Quiet zone: ' : 'Best option: '}
                  <strong>{rec.building_name} / Rm {rec.room_number}</strong>
                  {rec.noise_level != null && ` · ${Math.round((rec.noise_level / 120) * 100)}%`}
                </span>
              </div>
            )}
            {!rec && (
              <p className="mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                ⏳ Waiting for 5 stable readings to confirm quiet zone…
              </p>
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          <span className={`inline-block text-xs px-2 py-0.5 rounded-full border font-medium ${meta.tailwind}`}>
            {meta.label}
          </span>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{timeAgo(alert.timestamp)}</p>
        </div>
      </div>
    </div>
  );
}

function AlertsPage({ initialAlerts, error }) {
  const { noiseMap, alerts: liveAlerts, connected } = useNoise();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Merge initial + live, deduplicate by _id
  const allAlerts = useMemo(() => {
    const map = new Map();
    [...initialAlerts, ...liveAlerts].forEach(a => map.set(a._id || a.timestamp, a));
    return [...map.values()].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [initialAlerts, liveAlerts]);

  const displayed = useMemo(() => {
    let list = allAlerts;
    if (filter !== 'all') list = list.filter(a => a.status === filter);
    if (search.trim()) list = list.filter(a =>
      a.building_name?.toLowerCase().includes(search.toLowerCase()) ||
      a.room_number?.includes(search)
    );
    return list;
  }, [allAlerts, filter, search]);

  const counts = useMemo(() => {
    const c = { loud: 0, critical: 0 };
    allAlerts.forEach(a => { if (c[a.status] !== undefined) c[a.status]++; });
    return c;
  }, [allAlerts]);

  return (
    <AppShell connected={connected} alerts={liveAlerts} noiseMap={noiseMap}>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Noise Alerts</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {allAlerts.length} total · {counts.critical} critical · {counts.loud} loud
          </p>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input type="text" placeholder="Search building or room..." value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
          </div>
          <div className="flex gap-2">
            {['all','loud','critical'].map(f => {
              const active = filter === f;
              const meta = f !== 'all' ? getStatusMeta(f) : null;
              return (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${
                    active
                      ? (meta ? `${meta.tailwind} border-current` : 'bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 border-transparent')
                      : 'border-[var(--border)] hover:bg-[var(--bg-secondary)]'
                  }`}
                  style={!active ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' } : {}}>
                  {meta ? `${meta.emoji} ${meta.label}` : 'All'}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-500/30 p-4 mb-4 text-sm text-red-600 dark:text-red-400" style={{ backgroundColor: 'rgba(239,68,68,0.06)' }}>
            {error}
          </div>
        )}

        {displayed.length === 0 ? (
          <div className="text-center py-20 rounded-2xl border" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}>
            <p className="text-3xl mb-3">🔕</p>
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>No alerts</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>All rooms are within acceptable noise levels.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayed.map((a, i) => <AlertRow key={a._id || i} alert={a} />)}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function AlertsClient({ initialAlerts, initialStatuses, error }) {
  return (
    <NoiseProvider initialStatuses={initialStatuses} initialAlerts={initialAlerts}>
      <AlertsPage initialAlerts={initialAlerts} error={error} />
    </NoiseProvider>
  );
}
