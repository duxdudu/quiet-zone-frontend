export const STATUS_META = {
  quiet:    { label: 'Quiet',    emoji: '🟢', color: 'green',  tailwind: 'status-quiet',    dot: 'dot-quiet',    heatBg: 'rgba(34,197,94,0.7)'  },
  moderate: { label: 'Moderate', emoji: '🟡', color: 'yellow', tailwind: 'status-moderate', dot: 'dot-moderate', heatBg: 'rgba(234,179,8,0.7)'  },
  loud:     { label: 'Loud',     emoji: '🟠', color: 'orange', tailwind: 'status-loud',     dot: 'dot-loud',     heatBg: 'rgba(249,115,22,0.7)' },
  critical: { label: 'Critical', emoji: '🔴', color: 'red',    tailwind: 'status-critical', dot: 'dot-critical', heatBg: 'rgba(239,68,68,0.7)'  },
};

export function getStatusMeta(status) {
  return STATUS_META[status] || STATUS_META.quiet;
}

export function classifyNoise(db) {
  if (db <= 40) return 'quiet';
  if (db <= 70) return 'moderate';
  if (db <= 100) return 'loud';
  return 'critical';
}

export function formatTime(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
