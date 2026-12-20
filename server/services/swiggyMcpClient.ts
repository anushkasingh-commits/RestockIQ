// Adapter for the Swiggy MCP servers. Mock mode reads local files; live mode tries the real endpoint and falls back per call.
import { MCP_TIMEOUT_MS } from '../config/constants.js';
import type { Source } from '../types.js';
import { catalog, history, priors, mcpToolMap, type Purchase, type Signal } from './loadData.js';

export interface McpResult<T> {
  ok: boolean;
  data: T;
  source: Source;
  tool: string;
  server: string;
  args: Record<string, unknown>;
  latency_ms: number;
  raw_payload: unknown;
  error?: string;
}

const liveEnabled = (): boolean => (process.env.USE_LIVE_SWIGGY_MCP ?? 'false').toLowerCase() === 'true';

// Sends one JSON-RPC tools/call over Streamable HTTP with a 3-second budget. Throws on any failure.
async function liveToolCall(toolName: string, args: Record<string, unknown>): Promise<unknown> {
  const endpoint = process.env.SWIGGY_MCP_ENDPOINT;
  const token = process.env.SWIGGY_MCP_ACCESS_TOKEN;
  if (!endpoint || !token) throw new Error('SWIGGY_MCP_ENDPOINT or SWIGGY_MCP_ACCESS_TOKEN not set');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MCP_TIMEOUT_MS);
  try {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Authorization: `Bearer ${token}`,
    };
    // Initialise session, then call the tool. Session id comes back in a header per the MCP spec.
    const init = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'restockiq', version: '0.1.0' } },
      }),
      signal: controller.signal,
    });
    if (!init.ok) throw new Error(`initialize HTTP ${init.status}`);
    const sessionId = init.headers.get('mcp-session-id');
    const sessionHeaders = sessionId ? { ...headers, 'Mcp-Session-Id': sessionId } : headers;
    const call = await fetch(endpoint, {
      method: 'POST',
      headers: sessionHeaders,
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: toolName, arguments: args } }),
      signal: controller.signal,
    });
    if (!call.ok) throw new Error(`tools/call HTTP ${call.status}`);
    const text = await call.text();
    const jsonLine = text.split('\n').find((l) => l.startsWith('data:')) ?? text;
    return JSON.parse(jsonLine.replace(/^data:\s*/, ''));
  } finally {
    clearTimeout(timer);
  }
}

// Runs a call in live mode when enabled, otherwise returns mock data. Falls back to mock on any live error.
async function dispatch<T>(
  internalName: string,
  args: Record<string, unknown>,
  mockFn: () => T,
): Promise<McpResult<T>> {
  const started = Date.now();
  const map = mcpToolMap[internalName] ?? { server: 'Instamart', real_name: 'TBD' };
  const base = { tool: internalName, server: map.server, args };
  if (!liveEnabled()) {
    return { ok: true, data: mockFn(), source: 'MOCK', latency_ms: Date.now() - started, raw_payload: null, ...base };
  }
  try {
    const raw = await liveToolCall(map.real_name, args);
    // Live payload is shown in the trace; business fields still come from local data until schema mapping is verified.
    return { ok: true, data: mockFn(), source: 'LIVE', latency_ms: Date.now() - started, raw_payload: raw, ...base };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, data: mockFn(), source: 'FALLBACK', latency_ms: Date.now() - started, raw_payload: null, error: message, ...base };
  }
}

// Returns stock per SKU at a dark store.
export function getDarkStoreInventory(storeId: string, oosSkus: Set<string>) {
  return dispatch('get_nearby_dark_store_inventory', { store_id: storeId }, () =>
    Object.fromEntries(
      catalog.map((s) => [s.sku_id, oosSkus.has(s.sku_id) ? 0 : (s.dark_store_stock[storeId] ?? 0)]),
    ),
  );
}

// Returns name, price, pack size, category, margin and private-label flag for the given SKUs.
export function getProductDetails(skuIds: string[]) {
  return dispatch('get_product_details', { sku_ids: skuIds }, () =>
    catalog.filter((s) => skuIds.includes(s.sku_id)).map((s) => ({
      sku_id: s.sku_id, name: s.name, price: s.price, pack_size: s.pack_size,
      category: s.category, gross_margin_pct: s.gross_margin_pct, is_private_label: s.is_private_label,
    })),
  );
}

// Returns aggregated category or item priors for a hostel. Tier 2 = categories, Tier 3 = top items.
export function getHostelAndGroupmatePriors(hostelId: string, tier: 2 | 3) {
  return dispatch('get_hostel_and_groupmate_priors', { hostel_id: hostelId, tier }, () =>
    tier === 2
      ? { category_repeat_counts: priors[hostelId].room_group_sample.category_repeat_counts, room_members: priors[hostelId].room_group_sample.room_members }
      : { top_items: priors[hostelId].hostel_top_repeat_items },
  );
}

// Returns the simulated 60-day purchase history (mock mode only; live mode uses local simulation).
export function getPurchaseHistory(userId: string) {
  return dispatch('get_purchase_history', { user_id: userId }, (): Purchase[] => history[userId]?.purchases ?? []);
}

// Returns recent searches and orders (mock mode only).
export function searchRecentSignals(userId: string, extra: Signal[]) {
  return dispatch('search_recent_signals', { user_id: userId }, (): Signal[] => [
    ...(history[userId]?.recent_signals ?? []),
    ...extra,
  ]);
}
