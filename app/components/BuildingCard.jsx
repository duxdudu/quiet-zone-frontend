'use client';
import Link from 'next/link';
import StatusBadge from './StatusBadge';
import NoiseMeter from './NoiseMeter';
import { getStatusMeta } from '../lib/noise';

export default function BuildingCard({ building, liveStatus }) {
  const status = liveStatus || building.worstStatus || 'quiet';
  const meta   = getStatusMeta(status);

  return (
    <Link href={`/buildings/${building._id}`}>
      <div className="group relative rounded-2xl border overflow-hidden cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
           style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>

        {/* Top accent bar */}
        <div className="h-1 w-full transition-all duration-500" style={{ backgroundColor: meta.heatBg }} />

        {/* Hover glow */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
             style={{ background: `radial-gradient(ellipse at top, ${meta.heatBg.replace('0.7','0.05')}, transparent 70%)` }} />

        <div className="relative p-5">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: meta.heatBg }} />
                <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>{building.name}</h3>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{building.location}</p>
            </div>
            <StatusBadge status={status} pulse />
          </div>

          {/* Stats row */}
          <div className="flex gap-3 mb-4">
            {[
              { label: 'Floors', value: building.floors },
              { label: 'Rooms',  value: building.roomCount || 0 },
              { label: 'Noise',  value: building.avgNoise ? `${Math.round((building.avgNoise / 120) * 100)}%` : '—' },
            ].map(({ label, value }) => (
              <div key={label} className="flex-1 rounded-xl p-2.5 text-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{value}</p>
                <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</p>
              </div>
            ))}
          </div>

          {/* Noise bar */}
          <NoiseMeter level={building.avgNoise || 0} showLabel={false} />

          {/* Footer */}
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Tap to view rooms</span>
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--text-muted)' }}
                 fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>
    </Link>
  );
}
