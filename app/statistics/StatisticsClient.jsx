'use client';
import { useState, useEffect, useCallback } from 'react';
import { NoiseProvider, useNoise } from '../providers';
import AppShell from '../components/AppShell';
import { fetchStats } from '../lib/api';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

const DAYS_OPTIONS = [7, 14, 30];

const STATUS_COLORS = {
  quiet:    '#22c55e',
  moderate: '#eab308',
  loud:     '#f97316',
  critical: '#ef4444',
};

// Human-readable hour labels
function fmtHour(h) {
  if (h === 0)  return '12am';
  if (h < 12)  return `${h}am`;
  if (h === 12) return '12pm';
  return `${h - 12}pm`;
}

// Given hourlyByBuilding array, return per-building best hours
function getBestTimes(hourlyByBuilding) {
  if (!hourlyByBuilding?.length) return [];

  // Group by building
  const byBuilding = {};
  for (const row of hourlyByBuilding) {
    if (!byBuilding[row.building_name]) byBuilding[row.building_name] = [];
    byBuilding[row.building_name].push(row);
  }

  return Object.entries(byBuilding).map(([name, hours]) => {
    const sorted = [...hours].sort((a, b) => a.avgNoise - b.avgNoise);
    const best3  = sorted.slice(0, 3);
    const worst3 = sorted.slice(-3).reverse();
    const overallAvg = Math.round(hours.reduce((s, h) => s + h.avgNoise, 0) / hours.length);
    return { name, best3, worst3, overallAvg, hours: sorted };
  }).sort((a, b) => a.overallAvg - b.overallAvg);
}

function BestTimeCard({ building }) {
  const pct = Math.round((building.overallAvg / 120) * 100);
  const color = pct <= 33 ? '#22c55e' : pct <= 58 ? '#eab308' : pct <= 83 ? '#f97316' : '#ef4444';

  return (
    <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      {/* Building name + overall */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{building.name}</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Overall avg: <span className="font-semibold" style={{ color }}>{pct}% noise</span>
          </p>
        </div>
        <span className="text-2xl">{pct <= 33 ? '🟢' : pct <= 58 ? '🟡' : pct <= 83 ? '🟠' : '🔴'}</span>
      </div>

      {/* Best times */}
      <div className="mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#22c55e' }}>
          ✅ Best times to visit
        </p>
        <div className="flex flex-wrap gap-1.5">
          {building.best3.map(h => (
            <span key={h.hour}
              className="text-xs px-2.5 py-1 rounded-full font-medium border border-green-500/30"
              style={{ backgroundColor: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>
              {fmtHour(h.hour)} · {Math.round((h.avgNoise / 120) * 100)}%
            </span>
          ))}
        </div>
      </div>

      {/* Worst times */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#ef4444' }}>
          ⚠️ Avoid these times
        </p>
        <div className="flex flex-wrap gap-1.5">
          {building.worst3.map(h => (
            <span key={h.hour}
              className="text-xs px-2.5 py-1 rounded-full font-medium border border-red-500/30"
              style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
              {fmtHour(h.hour)} · {Math.round((h.avgNoise / 120) * 100)}%
            </span>
          ))}
        </div>
      </div>

      {/* 24h mini bar */}
      <div className="mt-3">
        <p className="text-[10px] mb-1" style={{ color: 'var(--text-muted)' }}>Noise across the day (midnight → 11pm)</p>
        <div className="flex items-end gap-px h-8">
          {Array.from({ length: 24 }, (_, i) => {
            const row = building.hours.find(h => h.hour === i);
            const p   = row ? Math.round((row.avgNoise / 120) * 100) : 0;
            const c   = p <= 33 ? '#22c55e' : p <= 58 ? '#eab308' : p <= 83 ? '#f97316' : '#ef4444';
            return (
              <div key={i} title={`${fmtHour(i)}: ${p}%`}
                className="flex-1 rounded-sm transition-all"
                style={{ height: `${Math.max(p, 4)}%`, backgroundColor: c, opacity: p ? 1 : 0.2 }} />
            );
          })}
        </div>
        <div className="flex justify-between text-[9px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
          <span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span>
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl border p-5 animate-pulse" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div className="h-4 w-32 rounded mb-4" style={{ backgroundColor: 'var(--bg-secondary)' }} />
      <div className="h-48 rounded" style={{ backgroundColor: 'var(--bg-secondary)' }} />
    </div>
  );
}

function SectionCard({ title, sub, children }) {
  return (
    <div className="rounded-2xl border p-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div className="mb-4">
        <h2 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{title}</h2>
        {sub && <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
      </div>
      {children}
    </div>
  );
}

function RoomRankRow({ rank, room, isQuietest }) {
  const pct = Math.round((room.avgNoise / 120) * 100);
  const color = isQuietest ? '#22c55e' : '#ef4444';
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="text-xs font-bold w-5 text-center" style={{ color: 'var(--text-muted)' }}>#{rank}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
          {room.building_name} / Rm {room.room_number}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
          </div>
          <span className="text-xs font-mono shrink-0" style={{ color: 'var(--text-muted)' }}>{pct}%</span>
        </div>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label, isCount }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border shadow-2xl p-3 text-xs"
         style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
      <p className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} className="flex items-center gap-1.5 mb-0.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
          <span style={{ color: 'var(--text-muted)' }}>{p.name}:</span>
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {isCount ? `${p.value} checks` : `${p.value}${p.unit || ''}`}
          </span>
        </p>
      ))}
    </div>
  );
};

function StatisticsPage({ initialStats, error: initError }) {
  const { noiseMap, alerts, connected } = useNoise();
  const [days, setDays]     = useState(7);
  const [stats, setStats]   = useState(initialStats);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState(initError);

  const load = useCallback(async (d) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchStats(d);
      setStats(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(days); }, [days, load]);

  const pieData = stats?.distribution?.map(d => ({
    name: d.status.charAt(0).toUpperCase() + d.status.slice(1),
    value: d.count,
    color: STATUS_COLORS[d.status] || '#94a3b8',
  })) || [];

  const buildingBarData = stats?.buildingAverages?.map(b => ({
    name: b.building_name,
    'Avg Noise %': Math.round((b.avgNoise / 120) * 100),
  })) || [];

  const trendData = stats?.dailyTrend?.map(d => ({
    date: d.date.slice(5), // MM-DD
    'Avg Noise %': Math.round((d.avgNoise / 120) * 100),
    Quiet: d.quiet,
    Moderate: d.moderate,
    Loud: d.loud,
    Critical: d.critical,
  })) || [];

  return (
    <AppShell connected={connected} alerts={alerts} noiseMap={noiseMap}>
      <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Statistics</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Noise analytics across campus</p>
        </div>
        {/* Day filter */}
        <div className="flex gap-1 p-1 rounded-xl border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
          {DAYS_OPTIONS.map(d => (
            <button key={d} onClick={() => setDays(d)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${days === d ? 'bg-blue-600 text-white shadow-sm' : 'hover:bg-[var(--bg-card)]'}`}
              style={days !== d ? { color: 'var(--text-muted)' } : {}}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Noise level legend */}
      <div className="rounded-2xl border p-4 mb-6" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
        <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
          Noise Level Guide — what the percentages mean
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { color: '#22c55e', label: 'Quiet',    range: '0 – 33%',  db: '0 – 40 dB',  desc: 'Library, empty room' },
            { color: '#eab308', label: 'Moderate', range: '34 – 58%', db: '41 – 70 dB', desc: 'Normal conversation' },
            { color: '#f97316', label: 'Loud',     range: '59 – 83%', db: '71 – 100 dB', desc: 'Busy hallway, music' },
            { color: '#ef4444', label: 'Critical', range: '84 – 100%', db: '101+ dB',   desc: 'Alarm, loud event' },
          ].map(({ color, label, range, db, desc }) => (
            <div key={label} className="flex items-start gap-3 rounded-xl p-3" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <span className="w-2.5 h-2.5 rounded-full mt-0.5 shrink-0" style={{ backgroundColor: color }} />
              <div>
                <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{label}</p>
                <p className="text-xs font-mono mt-0.5" style={{ color }}>{range}</p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{db}</p>
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[10px] mt-3" style={{ color: 'var(--text-muted)' }}>
          Higher % = louder room. 0% is completely silent, 100% is the loudest the sensor can detect.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 p-4 mb-6 text-sm text-red-600 dark:text-red-400" style={{ backgroundColor: 'rgba(239,68,68,0.06)' }}>
          {error} — make sure the backend is running and has data.
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : stats ? (
        <div className="space-y-4">
          {/* Decision card — best building recommendation */}
          {stats.buildingAverages?.length > 0 && (() => {
            const sorted  = [...stats.buildingAverages].sort((a, b) => a.avgNoise - b.avgNoise);
            const best    = sorted[0];
            const worst   = sorted[sorted.length - 1];
            const bestPct = Math.round((best.avgNoise / 120) * 100);
            const worstPct = Math.round((worst.avgNoise / 120) * 100);
            const diff    = worstPct - bestPct;
            return (
              <div className="rounded-2xl border p-5"
                   style={{ background: 'linear-gradient(135deg, rgba(34,197,94,0.08), rgba(84,131,179,0.08))', borderColor: 'rgba(34,197,94,0.3)' }}>
                <div className="flex items-start gap-4 flex-wrap">
                  <div className="text-3xl">🏆</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                      Best building to study in — last {days} days
                    </p>
                    <p className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{best.building_name}</p>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                      Averaged <span className="font-semibold text-green-600 dark:text-green-400">{bestPct}% noise</span> — {diff}% quieter than {worst.building_name} which was the noisiest at {worstPct}%.
                    </p>
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {sorted.map((b, i) => {
                        const pct = Math.round((b.avgNoise / 120) * 100);
                        const color = pct <= 33 ? '#22c55e' : pct <= 58 ? '#eab308' : pct <= 83 ? '#f97316' : '#ef4444';
                        return (
                          <div key={b.building_name} className="flex items-center gap-2 rounded-xl px-3 py-1.5 border text-xs font-medium"
                               style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
                            <span className="font-bold" style={{ color: 'var(--text-muted)' }}>#{i + 1}</span>
                            <span>{b.building_name}</span>
                            <span className="font-bold" style={{ color }}>{pct}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Best time to visit each building */}
          {stats.hourlyByBuilding?.length > 0 && (() => {
            const buildings = getBestTimes(stats.hourlyByBuilding);
            if (!buildings.length) return null;
            // Find the single best hour across all buildings
            const allBest = buildings.flatMap(b => b.best3.map(h => ({ ...h, building: b.name })));
            const topPick = allBest.sort((a, b) => a.avgNoise - b.avgNoise)[0];
            return (
              <div>
                <div className="rounded-2xl border p-4 mb-4"
                     style={{ background: 'linear-gradient(135deg, rgba(84,131,179,0.1), rgba(2,16,36,0.05))', borderColor: 'var(--border)' }}>
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">⏰</span>
                    <div>
                      <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                        Best time on campus right now
                      </p>
                      <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                        Based on the last {days} days, the quietest time to visit any building is around{' '}
                        <span className="font-bold" style={{ color: '#22c55e' }}>{fmtHour(topPick.hour)}</span>.
                        Head to <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{topPick.building}</span> — it averages only{' '}
                        <span className="font-bold" style={{ color: '#22c55e' }}>{Math.round((topPick.avgNoise / 120) * 100)}% noise</span> at that hour.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {buildings.map(b => <BestTimeCard key={b.name} building={b} />)}
                </div>
              </div>
            );
          })()}

          {/* Top row: quietest + loudest */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SectionCard title="Best Rooms to Study In" sub={`Consistently quietest rooms — last ${days} days`}>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {stats.quietestRooms?.length ? stats.quietestRooms.map((r, i) => (
                  <RoomRankRow key={i} rank={i + 1} room={r} isQuietest />
                )) : <p className="text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>No data yet</p>}
              </div>
            </SectionCard>

            <SectionCard title="Rooms to Avoid" sub={`Consistently loudest rooms — last ${days} days`}>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {stats.loudestRooms?.length ? stats.loudestRooms.map((r, i) => (
                  <RoomRankRow key={i} rank={i + 1} room={r} isQuietest={false} />
                )) : <p className="text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>No data yet</p>}
              </div>
            </SectionCard>
          </div>

          {/* Building averages bar chart */}
          <SectionCard title="Which Building Is Noisiest?" sub="Average noise level per building — lower bar means quieter building">
            {buildingBarData.length ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={buildingBarData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="Avg Noise %" fill="#5483B3" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>No data yet</p>}
          </SectionCard>

          {/* Trend line chart */}
          <SectionCard title="Has Campus Been Getting Quieter?" sub={`Noise level over time — a falling line means improving conditions — last ${days} days`}>
            {trendData.length ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="Avg Noise %" stroke="#5483B3" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>No data yet</p>}
          </SectionCard>

          {/* Status distribution + stacked bar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SectionCard
              title="How Noisy Was Campus Overall?"
              sub={`Proportion of time each noise level occurred — last ${days} days`}>
              {pieData.length ? (
                <>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                        {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                      </Pie>
                      <Tooltip content={<CustomTooltip isCount />} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <p className="text-[11px] mt-2 text-center leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    A bigger green slice means campus was mostly quiet. A large red or orange slice means noise was a frequent problem.
                  </p>
                </>
              ) : <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>No data yet</p>}
            </SectionCard>

            <SectionCard
              title="Noise Conditions Day by Day"
              sub={`How each day was split between quiet, moderate, loud and critical — last ${days} days`}>
              {trendData.length ? (
                <>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={trendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <Tooltip content={<CustomTooltip isCount />} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
                      <Bar dataKey="Quiet"    stackId="a" fill={STATUS_COLORS.quiet}    radius={[0,0,0,0]} />
                      <Bar dataKey="Moderate" stackId="a" fill={STATUS_COLORS.moderate} />
                      <Bar dataKey="Loud"     stackId="a" fill={STATUS_COLORS.loud} />
                      <Bar dataKey="Critical" stackId="a" fill={STATUS_COLORS.critical} radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                  <p className="text-[11px] mt-2 text-center leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    Each bar is one day. A mostly green bar = a good study day. Red or orange at the top = noise problems that day.
                  </p>
                </>
              ) : <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>No data yet</p>}
            </SectionCard>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 rounded-2xl border" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}>
          <p className="text-3xl mb-3">📊</p>
          <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>No statistics available</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Start the backend and let the simulator run for a few minutes.</p>
        </div>
      )}
    </AppShell>
  );
}

export default function StatisticsClient({ initialStats, initialStatuses, initialAlerts, error }) {
  return (
    <NoiseProvider initialStatuses={initialStatuses} initialAlerts={initialAlerts}>
      <StatisticsPage initialStats={initialStats} error={error} />
    </NoiseProvider>
  );
}
