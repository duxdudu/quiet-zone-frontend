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

const PIE_COLORS = ['#22c55e', '#eab308', '#f97316', '#ef4444'];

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
            {p.value}{p.unit || ''}
            {isCount && <span className="font-normal ml-1" style={{ color: 'var(--text-muted)' }}>sensor readings</span>}
          </span>
        </p>
      ))}
      {isCount && (
        <p className="mt-2 pt-2 border-t text-[10px]" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
          Each reading = 1 sensor tick (every 10s)
        </p>
      )}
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
          Percentage = (dB ÷ 120) × 100 — where 120 dB is the sensor maximum range.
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
          {/* Top row: quietest + loudest */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SectionCard title="Quietest Rooms" sub={`Last ${days} days — lowest avg noise`}>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {stats.quietestRooms?.length ? stats.quietestRooms.map((r, i) => (
                  <RoomRankRow key={i} rank={i + 1} room={r} isQuietest />
                )) : <p className="text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>No data yet</p>}
              </div>
            </SectionCard>

            <SectionCard title="Loudest Rooms" sub={`Last ${days} days — highest avg noise`}>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {stats.loudestRooms?.length ? stats.loudestRooms.map((r, i) => (
                  <RoomRankRow key={i} rank={i + 1} room={r} isQuietest={false} />
                )) : <p className="text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>No data yet</p>}
              </div>
            </SectionCard>
          </div>

          {/* Building averages bar chart */}
          <SectionCard title="Average Noise by Building" sub="Percentage of max noise level (120 dB)">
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
          <SectionCard title="Noise Trend Over Time" sub={`Daily average noise % — last ${days} days`}>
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
            <SectionCard title="Status Distribution" sub={`Total sensor readings by category — last ${days} days`}>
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
                  <p className="text-[10px] mt-1 text-center" style={{ color: 'var(--text-muted)' }}>
                    Numbers = how many times sensors recorded that status. Larger slice = more time spent in that noise level.
                  </p>
                </>
              ) : <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>No data yet</p>}
            </SectionCard>

            <SectionCard title="Daily Status Breakdown" sub={`Sensor readings per status per day — last ${days} days`}>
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
                  <p className="text-[10px] mt-1 text-center" style={{ color: 'var(--text-muted)' }}>
                    Bar height = total sensor readings that day. Taller bar = more data collected. Colors show how the day was split across noise levels.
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
