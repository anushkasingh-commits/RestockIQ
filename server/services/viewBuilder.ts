// Builds the full screen view from session state: cart, Smart Fill slots, auction, P&L, KPIs and cohort rows.
import { MAX_SMART_FILL_PRICE, MIN_MARGIN_PCT, SIGNAL_WINDOW_DAYS, DARK_STORE_ID } from '../config/constants.js';
import type { AppView, CartLine, SmartFillCard } from '../types.js';
import { runAdAuction } from './adAuction.js';
import { buildDepletionRows, rankScore, round2, type DepletionRow } from './depletionEngine.js';
import { hostelItemShare, resolveTier, roomCategoryShare } from './coldStartEngine.js';
import { assumption, assumptionItems, bids, catalog, history, personas, priors, skuById, type Signal } from './loadData.js';
import { computePnl } from './pnlCalculator.js';
import type { Session } from './session.js';

// Turns a category key like "personal_care" into "Personal care".
function catLabel(cat: string): string {
  const spaced = cat.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// Finds an in-stock sibling with the same product name (used for out-of-stock substitution).
export function findSubstitute(sku: string, oos: Set<string>): string | null {
  const original = skuById(sku);
  if (!original) return null;
  const match = catalog.find(
    (k) => k.sku_id !== sku && k.name === original.name && !oos.has(k.sku_id) && (k.dark_store_stock[DARK_STORE_ID] ?? 0) > 0,
  );
  return match?.sku_id ?? null;
}

// Pure function: session state in, full screen view out.
export function buildView(s: Session): AppView {
  const persona = personas.find((p) => p.persona_id === s.personaId) ?? personas[0];
  const tier = resolveTier(persona);
  const threshold = assumption('free_delivery_threshold');

  // Cart and money
  const cartLines: CartLine[] = Object.entries(s.cart)
    .filter(([, qty]) => qty > 0)
    .map(([sku_id, qty]) => {
      const k = skuById(sku_id)!;
      return { sku_id, name: k.name, pack_size: k.pack_size, price: k.price, qty, is_private_label: k.is_private_label };
    });
  const cartSkus = new Set(cartLines.map((l) => l.sku_id));
  const subtotal = round2(cartLines.reduce((sum, l) => sum + l.price * l.qty, 0));
  const baselineLines = persona.starting_cart.map((l) => ({ sku_id: l.sku_id, qty: l.qty }));
  const baselineSubtotal = round2(baselineLines.reduce((sum, l) => sum + skuById(l.sku_id)!.price * l.qty, 0));
  const gap = Math.max(0, threshold - subtotal);
  const freeDelivery = subtotal >= threshold;
  const deliveryFee = freeDelivery ? 0 : assumption('delivery_fee');
  const platformFee = assumption('platform_fee');
  const total = round2(subtotal + deliveryFee + platformFee);

  const adRevenue = round2(cartLines.reduce((sum, l) => sum + (s.sponsoredAdded[l.sku_id] ?? 0), 0));
  const pnl = computePnl(
    cartLines.map((l) => ({ price: l.price, qty: l.qty, gross_margin_pct: skuById(l.sku_id)!.gross_margin_pct })),
    adRevenue,
  );
  const pnlBaseline = computePnl(
    baselineLines.map((l) => ({ price: skuById(l.sku_id)!.price, qty: l.qty, gross_margin_pct: skuById(l.sku_id)!.gross_margin_pct })),
    0,
  );

  // Depletion and signals (history only applies to Tier 1)
  const hidden = new Set(Object.entries(s.snoozed).filter(([, v]) => v.until_day > s.simDay).map(([k]) => k));
  const purchases = tier === 1 ? history[persona.user_id]?.purchases ?? [] : [];
  const rows = buildDepletionRows(purchases, catalog, s.cycleOverrides);
  const rowBySku = new Map<string, DepletionRow>(rows.map((r) => [r.sku_id, r]));
  const candidates = new Set(
    rows.filter((r) => r.is_candidate && !s.oos.has(r.sku_id) && !hidden.has(r.sku_id)).map((r) => r.sku_id),
  );
  const signals: Signal[] = [
    ...(tier === 1 ? history[persona.user_id]?.recent_signals ?? [] : []),
    ...s.extraSignals,
  ].filter((x) => x.days_ago <= SIGNAL_WINDOW_DAYS);
  const affinityCategories = new Set(signals.map((x) => x.category));

  // Ad auction
  const skuCategory: Record<string, string> = Object.fromEntries(catalog.map((k) => [k.sku_id, k.category]));
  const auction = runAdAuction({
    bids,
    skuCategory,
    depletionCandidates: candidates,
    affinityCategories,
    cartSkus,
    hiddenSkus: hidden,
    oosSkus: s.oos,
    preferAffinity: s.extraSignals.length > 0 && tier === 1,
  });

  // Smart Fill: exclusions, scoring, then three governed slots
  const stock = (sku: string) => (s.oos.has(sku) ? 0 : skuById(sku)!.dark_store_stock[DARK_STORE_ID] ?? 0);
  const recent48h = new Set(rows.filter((r) => r.days_elapsed < 2).map((r) => r.sku_id));
  const maxMargin = Math.max(...catalog.map((k) => k.gross_margin_pct));
  const roomShare = tier === 2 ? roomCategoryShare(persona.hostel_id) : null;
  const hostelShare = tier === 3 ? hostelItemShare(persona.hostel_id) : null;

  const pool = catalog.filter(
    (k) =>
      k.is_replenishable &&
      k.price <= MAX_SMART_FILL_PRICE &&
      k.gross_margin_pct >= MIN_MARGIN_PCT &&
      stock(k.sku_id) > 0 &&
      !cartSkus.has(k.sku_id) &&
      !hidden.has(k.sku_id) &&
      !recent48h.has(k.sku_id),
  );
  const urgencyOf = (sku: string, category: string): number => {
    if (tier === 2) return roomShare!.share[category] ?? 0;
    if (tier === 3) return hostelShare![sku] ?? 0;
    return rowBySku.get(sku)?.ratio ?? 0;
  };
  const ranked = pool
    .map((k) => ({
      k,
      score: rankScore({
        price: k.price,
        gap,
        grossMarginPct: k.gross_margin_pct,
        maxMarginInCatalog: maxMargin,
        isPrivateLabel: k.is_private_label,
        depletionRatio: urgencyOf(k.sku_id, k.category),
      }),
    }))
    .sort((a, b) => b.score - a.score);

  // Reason text shown on each card
  const roomCounts = priors[persona.hostel_id].room_group_sample.category_repeat_counts;
  const roomMembers = priors[persona.hostel_id].room_group_sample.room_members;
  const reasonFor = (sku: string, category: string, isPl: boolean): string => {
    if (tier === 2) {
      const n = roomCounts[category] ?? 0;
      return n > 0 ? `Room group: ${catLabel(category)} • ${n} of ${roomMembers} members repeat-buy` : `Room group: ${catLabel(category)} • new to your room`;
    }
    if (tier === 3) {
      const pct = Math.round((hostelShare![sku] ?? 0) * 100);
      return pct > 0 ? `Top repeat buy at Hostel Block C • ${pct}% repeat buyers` : 'Popular at Hostel Block C';
    }
    const row = rowBySku.get(sku);
    if (row) {
      const left = Math.max(0, Math.round(row.cycle_days - row.days_elapsed));
      return `Bought ${row.days_elapsed} days ago • ${left} ${left === 1 ? 'day' : 'days'} left`;
    }
    return isPl ? 'New for you' : 'Routine pick';
  };

  const cards: SmartFillCard[] = [];
  const used = new Set<string>();
  const addCard = (sku: string, slot: 1 | 2 | 3, badge: string, sponsored: boolean, substituted: boolean, cpc: number | null) => {
    const k = skuById(sku)!;
    used.add(sku);
    cards.push({ sku_id: sku, name: k.name, pack_size: k.pack_size, price: k.price, slot, badge, sponsored, substituted, cpc });
  };

  // Slot 1: substitute for an out-of-stock depletion candidate, else the ad winner, else top organic pick
  const oosCandidate = [...s.oos].find((sku) => rowBySku.get(sku)?.is_candidate);
  const substitute = oosCandidate ? findSubstitute(oosCandidate, s.oos) : null;
  const substituteUsable = substitute !== null && !cartSkus.has(substitute) && !hidden.has(substitute);
  const winnerUsable = auction.winner_sku !== null && pool.some((k) => k.sku_id === auction.winner_sku);

  // A substitute in Slot 1 means the depletion ad is gone; any affinity bid that won only the auction is shown as not winning.
  const firedWins = auction.winner_type === 'affinity' && winnerUsable && s.extraSignals.length > 0;
  const substituteWins = substituteUsable && !firedWins;
  if (firedWins) {
    const latest = s.extraSignals[s.extraSignals.length - 1];
    addCard(auction.winner_sku!, 1, `Affinity • Ordered ${latest.query} ${latest.days_ago} days ago`, true, false, auction.winner_cpc);
  } else if (substituteWins) {
    const original = skuById(oosCandidate!)!;
    addCard(substitute!, 1, `Substituted for ${original.name} ${original.pack_size} (out of stock)`, false, true, null);
  } else if (winnerUsable) {
    const k = skuById(auction.winner_sku!)!;
    const sig = signals.find((x) => x.sku_id === k.sku_id);
    const badge = auction.winner_type === 'affinity' && sig
      ? `Affinity • Ordered ${sig.query} ${sig.days_ago} days ago`
      : reasonFor(k.sku_id, k.category, false);
    addCard(k.sku_id, 1, badge, true, false, auction.winner_cpc);
  } else if (ranked.length > 0) {
    const top = ranked[0].k;
    addCard(top.sku_id, 1, `Top pick • ${reasonFor(top.sku_id, top.category, top.is_private_label)}`, false, false, null);
  }

  // Slot 2: highest-scoring private-label item
  const pl = ranked.find((r) => r.k.is_private_label && !used.has(r.k.sku_id));
  if (pl) {
    const row = rowBySku.get(pl.k.sku_id);
    const badge = row ? `Private Label • Bought ${row.days_elapsed} days ago` : 'Private Label • New for you';
    addCard(pl.k.sku_id, 2, badge, false, false, null);
  }

  // Slot 3: highest-scoring remaining routine (non-private-label) item
  const routine = ranked.find((r) => !r.k.is_private_label && !used.has(r.k.sku_id));
  if (routine) {
    addCard(routine.k.sku_id, 3, reasonFor(routine.k.sku_id, routine.k.category, false), false, false, null);
  }

  const header =
    tier === 2
      ? 'Popular repeat essentials in your Room Group (anonymized).'
      : tier === 3
        ? 'Top campus repeat buys at Hostel Block C.'
        : 'Smart Fill for your cart: depletion, private label and routine picks.';

  const wishlistDefs = [
    { sku_id: 'surf_excel_1kg', roommate: 'Aarav' },
    { sku_id: 'vim_750ml', roommate: 'Riya' },
    { sku_id: 'nescafe_jar', roommate: 'Kabir' },
    { sku_id: 'tissue_2pack', roommate: 'Aarav' },
  ];

  const cohort = tier === 1
    ? rows.map((r) => ({ sku_id: r.sku_id, name: skuById(r.sku_id)!.name, ratio: r.ratio, days_elapsed: r.days_elapsed, cycle_days: r.cycle_days }))
    : [];
  const excluded = tier === 1
    ? [...new Set(purchases.filter((p) => !skuById(p.sku_id)!.is_replenishable).map((p) => skuById(p.sku_id)!.name))]
    : [];

  const aovLiftPct = baselineSubtotal > 0 ? Math.round(((subtotal - baselineSubtotal) / baselineSubtotal) * 100) : 0;

  return {
    persona,
    personas,
    mode: s.mode,
    status: {
      source: s.lastSource,
      label: s.lastSource === 'LIVE' ? 'MCP Connected' : s.lastSource === 'FALLBACK' ? 'Fallback' : 'Simulated MCP (Schema-Matched)',
    },
    cart: cartLines,
    subtotal,
    baseline_subtotal: baselineSubtotal,
    threshold,
    gap,
    free_delivery: freeDelivery,
    delivery_fee: deliveryFee,
    delivery_fee_standard: assumption('delivery_fee'),
    platform_fee: platformFee,
    total,
    smart_fill: { header, cards },
    roommate_wishlist: wishlistDefs.map((w) => {
      const k = skuById(w.sku_id)!;
      return { sku_id: w.sku_id, name: k.name, roommate: w.roommate, price: k.price, in_cart: cartSkus.has(w.sku_id) };
    }),
    kpis: {
      aov_lift_pct: aovLiftPct,
      private_label_in_cart: cartLines.some((l) => l.is_private_label),
      retention_multiplier: assumption('private_label_retention_multiplier'),
      ad_margin: assumption('ad_margin'),
      ad_revenue: adRevenue,
      promo_burn: 0,
    },
    pnl,
    pnl_baseline: pnlBaseline,
    auction: substituteWins
      ? {
          rows: auction.rows.map((r) => ({
            ...r,
            winner: false,
            status: r.winner ? (r.type === 'Eyelashes Affinity' ? 'AFFINITY MATCH' : 'DEPLETION MATCH') : r.status,
            price: r.winner ? bids.find((b) => b.sku_id === r.sku_id)!.bid : r.price,
          })),
          winner_sku: null,
          winner_cpc: null,
        }
      : { rows: auction.rows, winner_sku: auction.winner_sku, winner_cpc: auction.winner_cpc },
    cohort,
    excluded_non_consumables: excluded,
    mcp_servers: [
      { name: 'Instamart', tools: 16, status: 'up' },
      { name: 'Food', tools: 20, status: 'up' },
      { name: 'Dineout', tools: 11, status: 'up' },
      { name: 'Scenes', tools: 15, status: 'up' },
    ],
    trace: s.trace.slice(0, 200),
    assumptions: assumptionItems,
    chart: [
      { metric: 'Basket Value', standard: baselineSubtotal, restockiq: subtotal },
      { metric: 'Net Contribution', standard: pnlBaseline.net_contribution, restockiq: pnl.net_contribution },
    ],
  };
}

// Exposed for the trace headline: counts of sponsored, private-label and routine cards.
export function slotCounts(view: AppView): { sponsored: number; privateLabel: number; routine: number } {
  const sponsored = view.smart_fill.cards.filter((c) => c.sponsored).length;
  const privateLabel = view.smart_fill.cards.filter((c) => !c.sponsored && skuById(c.sku_id)!.is_private_label).length;
  const routine = view.smart_fill.cards.length - sponsored - privateLabel;
  return { sponsored, privateLabel, routine };
}
