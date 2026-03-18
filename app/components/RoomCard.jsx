'use client';
import StatusBadge from './StatusBadge';
import NoiseMeter from './NoiseMeter';
import { formatTime, getStatusMeta } from '../lib/noise';

const STATUS_RANK = { quiet: 0, moderate: 1, loud: 2, critical: 3 };
const TYPE_ICONS  = { dorm: '🛏', study_hall: '📚', lab: '🔬', common: '☕' };

export default function RoomCard({ room, liveData }) {
  const noise      = liveData?.noise_level ?? room.noise_level ?? 0;
  const status     = liveData?.status      ?? room.status      ?? 'quiet';
  const prevStatus = liveData?.prevStatus  ?? null;
  const ts         = liveData?.timestamp   ?? room.last_updated;
  const meta       = getStatusMeta(status);

  const changed    = prevStatus && prevStatus !== status;
  const gotWorse   = changed && STATUS_RANK[status]  > STATUS_RANK[prevStatus];
  const gotBetter  = changed && STATUS_RANK[status]  < STATUS_RANK[prevStatus];

  return (
    <div className="relative rounded-2xl border overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
         style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>

      {/* Top accent */}
      <div className="h-0.5 w-full transition-all duration-700" style={{ backgroundColor: meta.heatBg }} />

      {/* Subtle glow */}
      <div className="absolute inset-0 pointer-events-none"
           style={{ background: `radial-gradient(ellipse at bottom right, ${meta.heatBg.replace('0.7','0.06')}, transparent 60%)` }} />

      <div className="relative p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="text-sm">{TYPE_ICONS[room.type] || '🚪'}</span>
              <span className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {room.type?.replace('_', ' ')}
              </span>
            </div>
            <h4 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>Room {room.room_number}</h4>
          </div>
          <div className="flex flex-col items-end gap-1">
            <StatusBadge status={status} pulse />
            {gotWorse  && <span className="text-[10px] text-red-500 dark:text-red-400 font-semibold">↑ was {prevStatus}</span>}
            {gotBetter && <span className="text-[10px] text-green-500 dark:text-green-400 font-semibold">↓ was {prevStatus}</span>}
          </div>
        </div>

        {/* Meter */}
        <div className="mb-3">
          <NoiseMeter level={noise} />
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center text-xs" style={{ color: 'var(--text-muted)' }}>
          <span className="flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16" />
            </svg>
            Floor {room.floor}
          </span>
          <span>{formatTime(ts)}</span>
        </div>
      </div>
    </div>
  );
}
