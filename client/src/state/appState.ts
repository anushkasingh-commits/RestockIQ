// Single source of UI state: fetches the view from the API and exposes one function per user action.
import { useCallback, useEffect, useState } from 'react';
import type { AppView } from '../../../server/types';

const DEFAULT_PERSONA = 'returning_student';

// Calls the local API and throws with the server's error message on failure.
async function api(method: 'GET' | 'POST', path: string, body?: unknown): Promise<AppView> {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data as AppView;
}

export function useAppState() {
  const [view, setView] = useState<AppView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Runs one API call, stores the returned view, and surfaces any error in the banner.
  const run = useCallback(async (fn: () => Promise<AppView>) => {
    setBusy(true);
    try {
      setView(await fn());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    run(() => api('GET', `/api/state?persona=${DEFAULT_PERSONA}`));
  }, [run]);

  return {
    view,
    error,
    busy,
    loadPersona: (id: string) => run(() => api('GET', `/api/state?persona=${id}`)),
    addToCart: (sku: string) => run(() => api('POST', '/api/cart', { action: 'add', sku_id: sku })),
    changeQty: (sku: string, delta: number) =>
      run(() => api('POST', '/api/cart', { action: delta > 0 ? 'inc' : 'dec', sku_id: sku })),
    addRoomStaples: (skus: string[]) => run(() => api('POST', '/api/cart/room-staples', { sku_ids: skus })),
    snooze: (sku: string, reason: 'snooze' | 'already_have') => run(() => api('POST', '/api/snooze', { sku_id: sku, reason })),
    simulateOos: () => run(() => api('POST', '/api/simulate/oos')),
    simulateAffinity: () => run(() => api('POST', '/api/simulate/affinity')),
    setMode: (mode: 'solo' | 'roommate') => run(() => api('POST', '/api/mode', { mode })),
    reset: () => run(() => api('POST', '/api/reset')),
  };
}

export type AppActions = ReturnType<typeof useAppState>;
