import { getStatusMeta } from '../lib/noise';

export default function StatusBadge({ status, size = 'sm', pulse = false }) {
  const meta = getStatusMeta(status);
  const sz   = size === 'lg' ? 'text-sm px-3 py-1.5 gap-1.5' : 'text-xs px-2.5 py-1 gap-1';
  return (
    <span className={`inline-flex items-center rounded-full border font-semibold tracking-wide ${sz} ${meta.tailwind}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} ${pulse ? 'animate-pulse' : ''}`} />
      {meta.label}
    </span>
  );
}
