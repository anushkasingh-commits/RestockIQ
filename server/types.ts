// Shared types used by the server and by the client (type-only imports).
export type Source = 'LIVE' | 'MOCK' | 'FALLBACK';
export type TraceStatus = 'SUCCESS' | 'FALLBACK' | 'RECALIBRATED' | 'SUBSTITUTED';

export interface Sku {
  sku_id: string;
  name: string;
  category: string;
  price: number;
  pack_size: string;
  base_cycle_days: number;
  base_qty: number;
  net_qty: number;
  gross_margin_pct: number;
  is_private_label: boolean;
  is_replenishable: boolean;
  dark_store_stock: Record<string, number>;
}

export interface Bid {
  auction_name: string;
  sku_id: string;
  trigger_type: 'depletion' | 'affinity';
  category: string;
  bid: number;
  reserve_cpc: number;
}

export interface Persona {
  persona_id: string;
  label: string;
  user_id: string;
  has_history: boolean;
  room_linked: boolean;
  hostel_id: string;
  starting_cart: { sku_id: string; qty: number }[];
}

export interface TraceEntry {
  id: number;
  timestamp: string;
  server: string;
  tool: string;
  args: Record<string, unknown>;
  status: TraceStatus;
  latency_ms: number;
  response_summary: string;
  raw_payload: unknown;
}

export interface CartLine {
  sku_id: string;
  name: string;
  pack_size: string;
  price: number;
  qty: number;
  is_private_label: boolean;
}

export interface SmartFillCard {
  sku_id: string;
  name: string;
  pack_size: string;
  price: number;
  slot: 1 | 2 | 3;
  badge: string;
  sponsored: boolean;
  substituted: boolean;
  cpc: number | null;
}

export interface AuctionRow {
  auction_name: string;
  sku_id: string;
  type: string;
  price: number;
  status: string;
  winner: boolean;
}

export interface PnlBreakdown {
  gross_margin_sum: number;
  platform_fee: number;
  delivery_fee: number;
  ad_revenue: number;
  fulfilment_cost: number;
  net_contribution: number;
  item_count: number;
  target: number;
}

export interface AppView {
  persona: Persona;
  personas: Persona[];
  mode: 'solo' | 'roommate';
  status: { source: Source; label: string };
  cart: CartLine[];
  subtotal: number;
  baseline_subtotal: number;
  threshold: number;
  gap: number;
  free_delivery: boolean;
  delivery_fee: number;
  delivery_fee_standard: number;
  platform_fee: number;
  total: number;
  smart_fill: { header: string; cards: SmartFillCard[] };
  roommate_wishlist: { sku_id: string; name: string; roommate: string; price: number; in_cart: boolean }[];
  kpis: {
    aov_lift_pct: number;
    private_label_in_cart: boolean;
    retention_multiplier: number;
    ad_margin: number;
    ad_revenue: number;
    promo_burn: number;
  };
  pnl: PnlBreakdown;
  pnl_baseline: PnlBreakdown;
  auction: { rows: AuctionRow[]; winner_sku: string | null; winner_cpc: number | null };
  cohort: { sku_id: string; name: string; ratio: number; days_elapsed: number; cycle_days: number }[];
  excluded_non_consumables: string[];
  mcp_servers: { name: string; tools: number; status: 'up' | 'down' }[];
  trace: TraceEntry[];
  assumptions: { key: string; label: string; value: number; unit: string; source: string; verified: boolean }[];
  chart: { metric: string; standard: number; restockiq: number }[];
}
