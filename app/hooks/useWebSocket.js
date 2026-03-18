'use client';
import { useEffect, useRef, useCallback } from 'react';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'wss://quiet-zone-backend-2.onrender.com/ws';

/**
 * Manages a WebSocket connection with:
 * - auto-reconnect on close/error
 * - onOpen / onClose callbacks so the store can track real connection state
 * - client-side ping every 25s to keep the connection alive through proxies/firewalls
 */
export function useWebSocket(onMessage, onOpen, onClose) {
  const wsRef         = useRef(null);
  const reconnectRef  = useRef(null);
  const pingRef       = useRef(null);
  const onMessageRef  = useRef(onMessage);
  const onOpenRef     = useRef(onOpen);
  const onCloseRef    = useRef(onClose);

  onMessageRef.current = onMessage;
  onOpenRef.current    = onOpen;
  onCloseRef.current   = onClose;

  const stopPing = () => {
    if (pingRef.current) { clearInterval(pingRef.current); pingRef.current = null; }
  };

  const connect = useCallback(() => {
    // Don't stack connections
    if (wsRef.current?.readyState === WebSocket.CONNECTING) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      onOpenRef.current?.();
      // Send a ping frame every 25s to keep the connection alive
      stopPing();
      pingRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 25000);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'pong') return; // ignore keepalive replies
        onMessageRef.current(msg);
      } catch {}
    };

    ws.onclose = () => {
      stopPing();
      onCloseRef.current?.();
      reconnectRef.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      ws.close(); // triggers onclose → reconnect
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectRef.current);
      stopPing();
      wsRef.current?.close();
    };
  }, [connect]);
}
