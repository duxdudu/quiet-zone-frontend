'use client';
import { useMemo } from 'react';
import { getStatusMeta } from '../lib/noise';

export default function RoomComparison({ rooms, noiseMap, buildingName }) {
  const ranked = useMemo(() =>
    rooms.map(room => {
      const key    = `${buildingName}|${room.room_number}`;
      const live   = noiseMap[key];
      const noise  = live?.noise_level ?? room.noise_level ?? 0;
      const status = live?.status      ?? room.status      ?? 'quiet';
      return { ...room, noise, status };
    }).sort((a, b) => a.noise - b.noise),
    [rooms, noiseMap, buildingName]
  );

  const quietRooms = ranked.filter(r => r.status === 'quiet');
  const quietest   = ranked[0];
  const loudest    = ranked[ranked.length - 1];

  if (!ranked.length) return null;

  return (
    <div className="rounded-2xl border p-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <h3 className="font-semibold text-sm mb-0.5" style={{ color: 'var(--text-primary)' }}>
        📊 Room Noise Comparison
      </h3>
      <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>Ranked quietest → loudest · live</p>

      {/* No quiet zones warning */}
      {quietRooms.length === 0 && (
        <div className="mb-4 rounded-xl border border-red-500/30 px-4 py-3 flex items-start gap-2"
             style={{ backgroundColor: 'rgba(239,68,68,0.06)' }}>
          <span className="text-red-500 mt-0.5">🚨</span>
          <div>
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">No quiet zones in {buildingName}</p>
            <p className="text-xs mt-0.5 text-red-500/80">
              Best option: Room {quietest?.room_number} at {Math.round((quietest?.noise / 120) * 100)}%
            </p>
          </div>
        </div>
      )}

      {/* Quiet zones highlight */}
      {quietRooms.length > 0 && (
        <div className="mb-4 rounded-xl border border-green-500/30 px-4 py-3"
             style={{ backgroundColor: 'rgba(34,197,94,0.06)' }}>
          <p className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider mb-2">
            ✅ Quiet Zones ({quietRooms.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {quietRooms.map(r => (
              <span key={r.room_number}
                className="text-xs px-3 py-1 rounded-full border border-green-500/30 text-green-700 dark:text-green-300 font-medium"
                style={{ backgroundColor: 'rgba(34,197,94,0.1)' }}>
                Room {r.room_number} — {Math.round((r.noise / 120) * 100)}%
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Ranked list */}
      <div className="space-y-2">
        {ranked.map((room, idx) => {
          const meta = getStatusMeta(room.status);
          const pct  = loudest.noise > 0 ? Math.round((room.noise / loudest.noise) * 100) : 0;
          const diff = quietest ? room.noise - quietest.noise : 0;
          const isFirst = idx === 0;

          return (
            <div key={room.room_number}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 border transition-all"
              style={isFirst
                ? { backgroundColor: 'rgba(34,197,94,0.06)', borderColor: 'rgba(34,197,94,0.25)' }
                : { backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
              <span className="text-xs font-bold w-5 text-center" style={{ color: 'var(--text-muted)' }}>#{idx + 1}</span>
              <div className="w-20 shrink-0">
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Rm {room.room_number}</p>
                <p className="text-[10px] capitalize" style={{ color: 'var(--text-muted)' }}>{room.type?.replace('_',' ')}</p>
              </div>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border)' }}>
                <div className="h-full rounded-full transition-all duration-500"
                     style={{ width: `${pct}%`, backgroundColor: meta.heatBg }} />
              </div>
              <span className="text-xs font-mono w-10 text-right" style={{ color: 'var(--text-primary)' }}>
                {Math.round((room.noise / 120) * 100)}%
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full border font-medium w-20 text-center ${meta.tailwind}`}>
                {meta.label}
              </span>
              <span className="text-xs w-14 text-right shrink-0"
                    style={{ color: isFirst ? '#22c55e' : '#ef4444' }}>
                {isFirst ? 'quietest' : `+${Math.round((diff/120)*100)}%`}
              </span>
            </div>
          );
        })}
      </div>

      {/* Summary */}
      {ranked.length > 1 && (
        <div className="mt-4 pt-4 border-t flex gap-6 text-xs flex-wrap" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
          <span>Quietest: <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Rm {quietest.room_number} ({Math.round((quietest.noise/120)*100)}%)</span></span>
          <span>Loudest: <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Rm {loudest.room_number} ({Math.round((loudest.noise/120)*100)}%)</span></span>
          <span>Spread: <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{Math.round(((loudest.noise - quietest.noise)/120)*100)}%</span></span>
        </div>
      )}
    </div>
  );
}
