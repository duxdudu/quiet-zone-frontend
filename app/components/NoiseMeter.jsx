export default function NoiseMeter({ level, showLabel = true }) {
  const pct = Math.min(Math.round((level / 120) * 100), 100);
  const color =
    level <= 40  ? '#22c55e' :
    level <= 70  ? '#eab308' :
    level <= 100 ? '#f97316' :
                   '#ef4444';

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>
          <span>Noise level</span>
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{pct}%</span>
        </div>
      )}
      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <div className="h-full rounded-full transition-all duration-700"
             style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
