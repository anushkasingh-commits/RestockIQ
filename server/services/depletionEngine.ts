// Computes purchase-cycle depletion for each replenishable SKU and the Smart Fill ranking score.
import { RANK_WEIGHTS, CANDIDATE_THRESHOLD } from '../config/constants.js';
import type { Sku } from '../types.js';
import type { Purchase } from './loadData.js';

export interface DepletionRow {
  sku_id: string;
  days_elapsed: number;
  cycle_days: number;
  ratio: number;
  is_candidate: boolean;
}

// Volume-normalised cycle length: base_cycle_days × (net_qty / base_qty), or an EMA override after snooze.
export function cycleDaysFor(sku: Sku, override?: number): number {
  if (override !== undefined) return override;
  return sku.base_cycle_days * (sku.net_qty / sku.base_qty);
}

// Builds one depletion row per replenishable SKU that has a purchase in history.
export function buildDepletionRows(
  purchases: Purchase[],
  catalog: Sku[],
  cycleOverrides: Record<string, number> = {},
): DepletionRow[] {
  const rows: DepletionRow[] = [];
  for (const sku of catalog) {
    if (!sku.is_replenishable) continue;
    const bought = purchases.filter((p) => p.sku_id === sku.sku_id);
    if (bought.length === 0) continue;
    const daysElapsed = Math.min(...bought.map((p) => p.days_ago));
    const cycle = cycleDaysFor(sku, cycleOverrides[sku.sku_id]);
    const ratio = cycle > 0 ? daysElapsed / cycle : 0;
    rows.push({
      sku_id: sku.sku_id,
      days_elapsed: daysElapsed,
      cycle_days: round2(cycle),
      ratio: round2(ratio),
      is_candidate: ratio >= CANDIDATE_THRESHOLD,
    });
  }
  return rows;
}

// Gap fit: 1 when the item price equals the remaining gap to free delivery, falling toward 0 as they diverge.
export function gapFit(price: number, gap: number): number {
  return Math.max(0, 1 - Math.abs(price - gap) / Math.max(gap, 1));
}

// Ranking score from brief 6.1 using weights in constants.ts.
export function rankScore(input: {
  price: number;
  gap: number;
  grossMarginPct: number;
  maxMarginInCatalog: number;
  isPrivateLabel: boolean;
  depletionRatio: number;
}): number {
  const marginScore = input.maxMarginInCatalog > 0 ? input.grossMarginPct / input.maxMarginInCatalog : 0;
  const plBonus = input.isPrivateLabel ? 1 : 0;
  const urgency = Math.min(1, input.depletionRatio);
  return (
    RANK_WEIGHTS.gap_fit * gapFit(input.price, input.gap) +
    RANK_WEIGHTS.margin_score * marginScore +
    RANK_WEIGHTS.private_label_bonus * plBonus +
    RANK_WEIGHTS.depletion_urgency * urgency
  );
}

// Snooze recalibration (brief 6.2): exponential moving average of the cycle length.
export function recalibrateCycle(cycleOld: number, actualDaysObserved: number): number {
  return round2(0.7 * cycleOld + 0.3 * actualDaysObserved);
}

// Rounds to two decimals for display and stable comparisons.
export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
