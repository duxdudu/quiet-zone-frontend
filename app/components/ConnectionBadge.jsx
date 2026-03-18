export default function ConnectionBadge({ connected }) {
  return (
    <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border font-medium transition-all duration-300 ${
      connected
        ? 'border-green-500/40 text-green-700 dark:text-green-300 bg-green-500/10'
        : 'bg-transparent'
    }`}
    style={!connected ? { borderColor: 'var(--border)', color: 'var(--text-muted)' } : {}}>
      <span className={`w-1.5 h-1.5 rounded-full transition-all ${
        connected ? 'bg-green-500 animate-pulse' : 'bg-[#5483B3]'
      }`} />
      {connected ? 'Live' : 'Connecting…'}
    </div>
  );
}
