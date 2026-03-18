'use client';
import { getStatusMeta } from '../lib/noise';

export default function HeatMap({ rooms, noiseMap, buildingName }) {
  if (!rooms?.length) return null;

  const byFloor = rooms.reduce((acc, room) => {
    const f = room.floor || 1;
    if (!acc[f]) acc[f] = [];
    acc[f].push(room);
    return acc;
  }, {});

  const floors = Object.keys(byFloor).sort((a, b) => b - a);

  return (
    <div className="rounded-2xl border p-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <h3 className="font-semibold text-sm mb-1 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
        🗺️ Heat Map — {buildingName}
      </h3>
      <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>Live noise distribution by room</p>

      {/* Legend */}
      <div className="flex gap-4 mb-5 flex-wrap">
        {['quiet','moderate','loud','critical'].map(s => {
          const m = getStatusMeta(s);
          return (
            <div key={s} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: m.heatBg }} />
              {m.label}
            </div>
          );
        })}
      </div>

      <div className="space-y-5">
        {floors.map(floor => (
          <div key={floor}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
              Floor {floor}
            </p>
            <div className="grid grid-cols-6 gap-2">
              {byFloor[floor].map(room => {
                const key    = `${buildingName}|${room.room_number}`;
                const live   = noiseMap[key];
                const status = live?.status ?? room.status ?? 'quiet';
                const noise  = live?.noise_level ?? room.noise_level ?? 0;
                const meta   = getStatusMeta(status);
                const pct    = Math.round((noise / 120) * 100);

                return (
                  <div key={room.room_number}
                    title={`Room ${room.room_number}: ${pct}% (${meta.label})`}
                    className="aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-bold cursor-default transition-all duration-500 border"
                    style={{
                      backgroundColor: meta.heatBg,
                      borderColor: meta.heatBg,
                      color: '#fff',
                      textShadow: '0 1px 2px rgba(0,0,0,0.4)',
                    }}>
                    <span className="text-[11px] font-bold">{room.room_number}</span>
                    <span className="text-[9px] opacity-90 mt-0.5">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
