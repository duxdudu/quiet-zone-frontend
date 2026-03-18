'use client';
import { useState, useCallback } from 'react';
import { useWebSocket } from './useWebSocket';
import { classifyNoise } from '../lib/noise';

function statusesToMap(statuses) {
  const map = {};
  for (const s of statuses) {
    map[`${s.building_name}|${s.room_number}`] = {
      noise_level: s.noise_level,
      status: s.status,
      timestamp: s.timestamp,
      prevStatus: null,
    };
  }
  return map;
}

export function useNoiseStore(initialStatuses = [], initialAlerts = []) {
  const [noiseMap, setNoiseMap] = useState(() => statusesToMap(initialStatuses));
  const [alerts, setAlerts]     = useState(initialAlerts);
  const [connected, setConnected] = useState(false);

  const handleMessage = useCallback((msg) => {
    if (msg.type === 'noise_update') {
      const d = msg.data;
      const key = `${d.building_name}|${d.room_number}`;
      setNoiseMap(prev => ({
        ...prev,
        [key]: {
          noise_level: d.noise_level,
          status: d.status || classifyNoise(d.noise_level),
          timestamp: d.timestamp,
          prevStatus: prev[key]?.status ?? null,
        },
      }));
      if (d.alert) {
        setAlerts(prev => [d.alert, ...prev].slice(0, 50));
      }
    }
  }, []);

  // Track real socket open/close — not tied to data arrival
  const handleOpen  = useCallback(() => setConnected(true),  []);
  const handleClose = useCallback(() => setConnected(false), []);

  useWebSocket(handleMessage, handleOpen, handleClose);

  return { noiseMap, alerts, connected };
}
