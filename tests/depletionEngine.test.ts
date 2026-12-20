// Tests for cycle normalisation, depletion ratio, candidate flag, ranking and the snooze EMA.
import { describe, expect, it } from 'vitest';
import { buildDepletionRows, cycleDaysFor, gapFit, recalibrateCycle } from '../server/services/depletionEngine';
import { catalog, history, skuById } from '../server/services/loadData';

describe('depletionEngine', () => {
  it('normalises cycle length by volume (500ml vs 50ml are not treated the same)', () => {
    const base = { base_cycle_days: 30, base_qty: 500 } as const;
    const big = cycleDaysFor({ ...skuFixture(), ...base, net_qty: 500 });
    const small = cycleDaysFor({ ...skuFixture(), ...base, net_qty: 50 });
    expect(big).toBe(30);
    expect(small).toBe(3);
  });

  it('flags Vaseline 42g (29 of 30 days) as a replenishment candidate', () => {
    const rows = buildDepletionRows(history.campus_7402.purchases, catalog);
    const vaseline = rows.find((r) => r.sku_id === 'vaseline_42g');
    expect(vaseline).toBeDefined();
    expect(vaseline!.ratio).toBeCloseTo(0.97, 2);
    expect(vaseline!.is_candidate).toBe(true);
  });

  it('does not flag Almonds (18 of 30 days) as a candidate', () => {
    const rows = buildDepletionRows(history.campus_7402.purchases, catalog);
    const almonds = rows.find((r) => r.sku_id === 'almonds');
    expect(almonds!.ratio).toBeCloseTo(0.6, 2);
    expect(almonds!.is_candidate).toBe(false);
  });

  it('never produces rows for non-replenishable items (kettle, umbrella)', () => {
    const rows = buildDepletionRows(history.campus_7402.purchases, catalog);
    expect(rows.some((r) => r.sku_id === 'electric_kettle' || r.sku_id === 'umbrella')).toBe(false);
  });

  it('gap fit is 1 at the exact gap and falls toward 0 as price diverges', () => {
    expect(gapFit(64, 64)).toBe(1);
    expect(gapFit(0, 64)).toBe(0);
    expect(gapFit(128, 64)).toBe(0);
  });

  it('snooze EMA follows cycle_new = 0.7 × old + 0.3 × observed', () => {
    expect(recalibrateCycle(30, 29)).toBe(29.7);
  });
});

// Minimal SKU fixture for the cycle-normalisation test.
function skuFixture() {
  return {
    sku_id: 'fixture', name: 'fixture', category: 'x', price: 1, pack_size: '', base_cycle_days: 30, base_qty: 500,
    net_qty: 500, gross_margin_pct: 0.1, is_private_label: false, is_replenishable: true, dark_store_stock: {},
  };
}

// Keeps skuById referenced so unused-import lint stays quiet when this file grows.
void skuById;
