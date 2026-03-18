'use client';
import { useState } from 'react';
import { formatTime } from '../lib/noise';

function Recommendation({ rec }) {
  if (!rec) return (
    <div className="rounded-xl border px-3 py-2 mt-2"
         style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-secondary)' }}>
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        ⏳ Waiting for 5 stable readings to confirm a quiet room…
      </p>
    </div>
  );

  const noisePct = Math.min(Math.round((rec.noise_level / 120) * 100), 100);
  const confirmed = rec.confirmed;

  return (
    <div className={`rounded-xl border px-3 py-2.5 mt-2 ${
      confirmed ? 'border-green-500/30 bg-green-500/10' : 'border-yellow-500/30 bg-yellow-500/10'
    }`}>
      <p className={`text-xs font-semibold mb-1 ${confirmed ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
        💡 Recommended Room
        {confirmed && <span className="ml-1 font-normal opacity-70">· confirmed ({rec.stable_readings} readings)</span>}
      </p>
      <p className={`text-sm font-bold ${confirmed ? 'text-green-700 dark:text-green-300' : 'text-yellow-700 dark:text-yellow-300'}`}>
        {rec.building_name} — Room {rec.room_number}
      </p>
      <p className={`text-xs mt-0.5 capitalize ${confirmed ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
        {rec.status} · {noisePct}% noise
      </p>
      <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <div className={`h-full rounded-full transition-all duration-500 ${confirmed ? 'bg-green-500' : 'bg-yellow-500'}`}
             style={{ width: `${noisePct}%` }} />
      </div>
    </div>
  );
}

export default function AlertPanel({ alerts, noiseMap = {} }) {
  const [open, setOpen] = useState(false);
  const count = alerts.length;

  return (
    <div className="relative">
      <button onClick={() => setOpen(o => !o)}
        className="relative flex items-center gap-2 px-3 py-1.5 rounded-xl border text-sm font-medium transition-all"
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--border)'}
        onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
        aria-label="Toggle alerts">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        <span>Alerts</span>
        {count > 0 && (
          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />

          <div className="absolute right-0 top-11 w-96 max-h-[36rem] overflow-y-auto rounded-2xl border shadow-2xl z-50"
               style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            {/* Header */}
            <div className="sticky top-0 flex items-center justify-between px-4 py-3 border-b backdrop-blur-xl"
                 style={{ backgroundColor: 'color-mix(in srgb, var(--bg-card) 90%, transparent)', borderColor: 'var(--border)' }}>
              <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                🔔 Noise Alerts
                {count > 0 && <span className="ml-2 text-xs font-normal" style={{ color: 'var(--text-muted)' }}>({count})</span>}
              </span>
              <button onClick={() => setOpen(false)}
                className="w-6 h-6 flex items-center justify-center rounded-lg text-lg leading-none transition-all"
                style={{ color: 'var(--text-muted)' }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = ''}>
                ×
              </button>
            </div>

            {count === 0 ? (
              <div className="p-8 text-center">
                <p className="text-2xl mb-2">🔕</p>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No alerts right now</p>
              </div>
            ) : (
              <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {alerts.map((alert, i) => {
                  const noisePct = Math.min(Math.round((alert.noise_level / 120) * 100), 100);
                  return (
                    <li key={i} className="p-4">
                      <div className="flex items-start gap-3">
                        <span className="text-red-500 text-base mt-0.5 shrink-0">🚨</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium leading-snug text-red-600 dark:text-red-400">{alert.message}</p>
                          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{formatTime(alert.timestamp)}</p>
                          <div className="mt-2">
                            <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                              <span>Noise level</span>
                              <span className="font-bold text-red-500">{noisePct}%</span>
                            </div>
                            <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                              <div className="h-full rounded-full bg-red-500 transition-all duration-500"
                                   style={{ width: `${noisePct}%` }} />
                            </div>
                          </div>
                          <Recommendation rec={alert.recommendation ?? null} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
