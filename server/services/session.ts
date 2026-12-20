// Single in-memory demo session: cart, persona, snoozes, simulator flags and the trace feed. Actions mutate it.
import { DARK_STORE_ID, SHORT_LABELS, SNOOZE_DAYS } from '../config/constants.js';
import type { AppView, Source, TraceEntry } from '../types.js';
import { buildDepletionRows, cycleDaysFor, recalibrateCycle, round2 } from './depletionEngine.js';
import { resolveTier } from './coldStartEngine.js';
import { history, mcpToolMap, personas, skuById, catalog, type Signal } from './loadData.js';
import { getDarkStoreInventory, getHostelAndGroupmatePriors, getPurchaseHistory, searchRecentSignals, type McpResult } from './swiggyMcpClient.js';
import { buildView, findSubstitute, slotCounts } from './viewBuilder.js';

export interface Session {
  personaId: string;
  mode: 'solo' | 'roommate';
  cart: Record<string, number>;
  snoozed: Record<string, { until_day: number }>;
  cycleOverrides: Record<string, number>;
  oos: Set<string>;
  extraSignals: Signal[];
  sponsoredAdded: Record<string, number>;
  simDay: number;
  trace: TraceEntry[];
  nextTraceId: number;
  lastSource: Source;
}

const DEFAULT_PERSONA = 'returning_student';
let session: Session | null = null;

// Creates a fresh session for a persona with its starting cart and an empty trace.
function newSession(personaId: string): Session {
  const persona = personas.find((p) => p.persona_id === personaId) ?? personas[0];
  return {
    personaId: persona.persona_id,
    mode: 'solo',
    cart: Object.fromEntries(persona.starting_cart.map((l) => [l.sku_id, l.qty])),
    snoozed: {},
    cycleOverrides: {},
    oos: new Set<string>(),
    extraSignals: [],
    sponsoredAdded: {},
    simDay: 0,
    trace: [],
    nextTraceId: 0,
    lastSource: 'MOCK',
  };
}

// Prepends a trace entry so the newest appears first.
function addTrace(s: Session, entry: Omit<TraceEntry, 'id' | 'timestamp'>): void {
  s.trace.unshift({ id: ++s.nextTraceId, timestamp: new Date().toISOString(), ...entry });
}

// Records an MCP adapter result in the trace and remembers its source for the status pill.
function logMcp<T>(s: Session, result: McpResult<T>, headline: string): void {
  const status = result.source === 'FALLBACK' ? 'FALLBACK' : 'SUCCESS';
  addTrace(s, {
    server: result.server,
    tool: result.tool,
    args: result.args,
    status,
    latency_ms: result.latency_ms,
    response_summary: headline + (result.source === 'FALLBACK' ? ` [fallback to mock: ${result.error}]` : ''),
    raw_payload: result.source === 'LIVE' ? result.raw_payload : result.data,
  });
  s.lastSource = result.source;
}

// Records a local (non-MCP) step such as the consumable filter or P&L, using a mapped tool name.
function logLocal(s: Session, tool: string, args: Record<string, unknown>, headline: string, status: TraceEntry['status'], payload: unknown): void {
  addTrace(s, {
    server: mcpToolMap[tool]?.server ?? 'RestockIQ',
    tool,
    args,
    status,
    latency_ms: 0,
    response_summary: headline,
    raw_payload: payload,
  });
}

// Runs the load-time service calls and writes the five required trace events.
async function runLoadSequence(s: Session): Promise<void> {
  const persona = personas.find((p) => p.persona_id === s.personaId)!;
  const tier = resolveTier(persona);

  const purchases = await getPurchaseHistory(persona.user_id);
  logMcp(s, purchases, `Lifecycle AI: Analyzed 60-day history for user_id: ${persona.user_id}`);

  const signals = await searchRecentSignals(persona.user_id, s.extraSignals);
  logMcp(s, signals, 'Lifecycle AI: Loaded persona & recent signals');

  const nonReplenishable = catalog.filter((k) => !k.is_replenishable).map((k) => k.name);
  logLocal(
    s,
    'filter_items_by_depletion_gap',
    { rule: 'is_replenishable === false' },
    `Consumable Filter: Excluded ${nonReplenishable.length} non-replenishable items (${nonReplenishable.map((n) => n.replace(/ \(.*\)$/, '')).join(', ')})`,
    'SUCCESS',
    { excluded: nonReplenishable },
  );

  const inventory = await getDarkStoreInventory(DARK_STORE_ID, s.oos);
  logMcp(s, inventory, `Instamart MCP: get_nearby_dark_store_inventory(store_id="${DARK_STORE_ID}")`);

  if (tier !== 1) {
    const priors = await getHostelAndGroupmatePriors(persona.hostel_id, tier);
    logMcp(s, priors, `Cold-start Tier ${tier}: get_hostel_and_groupmate_priors(tier=${tier}) • aggregated only`);
  }

  // Ad auction and slot trace need the computed view, so they come after the calls.
  const view = buildView(s);
  const winner = view.auction.winner_sku ? skuLabel(view.auction.winner_sku) : null;
  const winnerText = winner && view.auction.winner_cpc !== null
    ? `Winner: ${winner} @ ₹${view.auction.winner_cpc.toFixed(2)} CPC`
    : 'no eligible winner';
  logLocal(
    s,
    'run_ad_auction',
    { trigger_types: ['depletion', 'affinity'] },
    `Ad Auction: Ranked depletion & affinity bids (${winnerText})`,
    'SUCCESS',
    { rows: view.auction.rows },
  );
  const counts = slotCounts(view);
  logLocal(
    s,
    'compute_pnl',
    { slots: view.smart_fill.cards.length },
    `Margin Ranker: Dispatched ${view.smart_fill.cards.length} governed slots (${counts.sponsored} Sponsored, ${counts.privateLabel} Private Label, ${counts.routine} Routine)`,
    'SUCCESS',
    { cards: view.smart_fill.cards },
  );
}

// Looks up a short display label for a SKU.
function skuLabel(sku: string): string {
  return SHORT_LABELS[sku] ?? skuById(sku)?.name ?? sku;
}

// Logs the re-rank and P&L after any cart or signal change.
function afterChange(s: Session, label: string): void {
  const v = buildView(s);
  logLocal(
    s,
    'compute_pnl',
    { subtotal: v.subtotal, items: v.pnl.item_count },
    `P&L after ${label}: subtotal ₹${v.subtotal}, net contribution ₹${v.pnl.net_contribution.toFixed(2)} (target ₹30)`,
    'SUCCESS',
    { pnl: v.pnl },
  );
  const counts = slotCounts(v);
  logLocal(
    s,
    'compute_pnl',
    { cards: v.smart_fill.cards.length },
    `Margin Ranker: Re-ranked Smart Fill (${counts.sponsored} Sponsored, ${counts.privateLabel} Private Label, ${counts.routine} Routine)`,
    'SUCCESS',
    { cards: v.smart_fill.cards },
  );
}

// Returns the current session, creating a fresh one for the requested persona when it differs.
export async function getOrCreateSession(personaId: string | undefined): Promise<Session> {
  const wanted = personaId ?? DEFAULT_PERSONA;
  if (!session || session.personaId !== wanted) {
    session = newSession(wanted);
    await runLoadSequence(session);
  }
  return session;
}

// Restores the default Returning Student state and clears the trace.
export function resetSession(): Session {
  session = newSession(DEFAULT_PERSONA);
  return session;
}

// Returns the active session, or throws when none has been created yet.
export function activeSession(): Session {
  if (!session) throw new Error('No session yet. Call GET /api/state first.');
  return session;
}

// Builds the view for the active session.
export function currentView(): AppView {
  return buildView(activeSession());
}

// Adds one unit of a SKU from a Smart Fill card or the wishlist. Records CPC once if the SKU was the sponsored card.
export function addToCart(sku: string): AppView {
  const s = activeSession();
  const before = buildView(s);
  const card = before.smart_fill.cards.find((c) => c.sku_id === sku);
  s.cart[sku] = (s.cart[sku] ?? 0) + 1;
  if (card?.sponsored && card.cpc !== null && s.sponsoredAdded[sku] === undefined) {
    s.sponsoredAdded[sku] = card.cpc;
    logLocal(s, 'run_ad_auction', { sku_id: sku }, `Ad Auction: Sponsored item added • simulated CPC ₹${card.cpc.toFixed(2)} recognised as ad revenue`, 'SUCCESS', { cpc: card.cpc });
  }
  afterChange(s, `+ Add ${skuById(sku)!.name}`);
  return buildView(s);
}

// Adds one room staple per wishlist item that is not yet in the cart, in one basket expansion.
export function addRoomStaples(skus: string[]): AppView {
  const s = activeSession();
  const added: string[] = [];
  for (const sku of skus) {
    if (!s.cart[sku]) {
      s.cart[sku] = 1;
      added.push(sku);
    }
  }
  const total = added.reduce((sum, sku) => sum + skuById(sku)!.price, 0);
  logLocal(s, 'get_hostel_and_groupmate_priors', { mode: 'roommate_sync' }, `Roommate Sync: Basket expanded by ${added.length} room staples (+₹${total})`, 'SUCCESS', { added });
  afterChange(s, 'Roommate Sync');
  return buildView(s);
}

// Changes a cart line quantity by delta. Quantity 0 removes the line.
export function changeQty(sku: string, delta: number): AppView {
  const s = activeSession();
  const next = (s.cart[sku] ?? 0) + delta;
  if (next <= 0) delete s.cart[sku];
  else s.cart[sku] = next;
  afterChange(s, `${delta > 0 ? '+' : '−'} ${skuById(sku)!.name}`);
  return buildView(s);
}

// Hides a SKU for 14 days and recalibrates its cycle with the EMA from brief 6.2.
export function snoozeSku(sku: string, reason: 'snooze' | 'already_have'): AppView {
  const s = activeSession();
  const persona = personas.find((p) => p.persona_id === s.personaId)!;
  const purchases = resolveTier(persona) === 1 ? history[persona.user_id]?.purchases ?? [] : [];
  const k = skuById(sku)!;
  const oldCycle = cycleDaysFor(k, s.cycleOverrides[sku]);
  const bought = purchases.filter((p) => p.sku_id === sku);
  const observed = bought.length ? Math.min(...bought.map((p) => p.days_ago)) : null;
  const newCycle = observed === null ? oldCycle : recalibrateCycle(oldCycle, observed);

  s.cycleOverrides[sku] = newCycle;
  s.snoozed[sku] = { until_day: s.simDay + SNOOZE_DAYS };
  const reasonText = reason === 'already_have' ? 'Already Have It' : 'Snooze 14d';
  const headline = observed === null
    ? `${k.name} hidden 14 days (${reasonText}); no purchase history, cycle unchanged`
    : `${k.name} cycle ${round2(oldCycle)} → ${newCycle} days (EMA = 0.7×${round2(oldCycle)} + 0.3×${observed})`;
  afterChange(s, reasonText);
  logLocal(s, 'recalibrate_cycle', { sku_id: sku, reason, actual_days_observed: observed, cycle_new: newCycle }, headline, 'RECALIBRATED', { old_cycle: oldCycle, new_cycle: newCycle, observed });
  return buildView(s);
}

// Marks Vaseline 42g out of stock at the dark store and logs the in-stock substitute.
export async function simulateOutOfStock(): Promise<AppView> {
  const s = activeSession();
  s.oos.add('vaseline_42g');
  const inventory = await getDarkStoreInventory(DARK_STORE_ID, s.oos);
  logMcp(s, inventory, `Instamart MCP: get_nearby_dark_store_inventory(store_id="${DARK_STORE_ID}") • vaseline_42g stock = 0`);
  afterChange(s, 'dark-store stock-out');
  const sub = findSubstitute('vaseline_42g', s.oos);
  logLocal(
    s,
    'filter_items_by_depletion_gap',
    { original_sku: 'vaseline_42g', replacement_sku: sub, reason: 'OOS_AUTO_SUBSTITUTE' },
    sub
      ? `vaseline_42g → ${sub} (reason: OOS_AUTO_SUBSTITUTE)`
      : 'vaseline_42g has no in-stock substitute (reason: OOS_AUTO_SUBSTITUTE)',
    'SUBSTITUTED',
    { original_sku: 'vaseline_42g', replacement_sku: sub },
  );
  return buildView(s);
}

// Adds a fresh beauty affinity signal (False Eyelashes) so the affinity bid takes Slot 1.
export async function simulateAffinity(): Promise<AppView> {
  const s = activeSession();
  const signal: Signal = { type: 'order', query: 'False Eyelashes', category: 'eye_makeup', sku_id: 'maybelline_kajal', days_ago: 3 };
  if (!s.extraSignals.some((x) => x.query === signal.query)) s.extraSignals.push(signal);
  const persona = personas.find((p) => p.persona_id === s.personaId)!;
  const signals = await searchRecentSignals(persona.user_id, s.extraSignals);
  logMcp(s, signals, 'Affinity signal: Ordered False Eyelashes 3 days ago → Eye Makeup category');
  afterChange(s, 'beauty affinity signal');
  return buildView(s);
}

// Switches between solo cart and roommate sync. Display only, so no trace entry.
export function setMode(mode: 'solo' | 'roommate'): AppView {
  const s = activeSession();
  s.mode = mode;
  return buildView(s);
}
