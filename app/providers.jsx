'use client';
import { createContext, useContext } from 'react';
import { useNoiseStore } from './hooks/useNoiseStore';
import { ThemeProvider } from './hooks/useTheme';

const NoiseContext = createContext(null);

export function NoiseProvider({ children, initialStatuses = [], initialAlerts = [] }) {
  const store = useNoiseStore(initialStatuses, initialAlerts);
  return <NoiseContext.Provider value={store}>{children}</NoiseContext.Provider>;
}

export function useNoise() {
  return useContext(NoiseContext);
}

export { ThemeProvider };
