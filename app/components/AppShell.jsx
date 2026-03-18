'use client';
import Sidebar from './Sidebar';
import ConnectionBadge from './ConnectionBadge';
import AlertPanel from './AlertPanel';

export default function AppShell({ children, connected = false, alerts = [], noiseMap = {} }) {
  return (
    <div className="flex min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <Sidebar alertCount={alerts.length} />

      {/* Main — offset by sidebar */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-56 transition-all duration-300">

        {/* Top bar */}
        <header className="sticky top-0 z-20 h-14 flex items-center justify-end gap-3 px-4 sm:px-6 border-b backdrop-blur-xl"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bg-card) 85%, transparent)',
                  borderColor: 'var(--border)',
                }}>
          <ConnectionBadge connected={connected} />
          <AlertPanel alerts={alerts} noiseMap={noiseMap} />
        </header>

        {/* Page content */}
        <main className="flex-1 px-4 sm:px-6 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
