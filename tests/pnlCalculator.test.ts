// Tests for the per-order contribution formula and the two figures the brief requires.
import { describe, expect, it } from 'vitest';
import { computePnl } from '../server/services/pnlCalculator';
import { skuById } from '../server/services/loadData';

// Builds P&L lines from SKU ids and quantities.
function lines(items: [string, number][]) {
  return items.map(([sku, qty]) => {
    const k = skuById(sku)!;
    return { price: k.price, qty, gross_margin_pct: k.gross_margin_pct };
  });
}

describe('pnlCalculator', () => {
  it('default cart (₹135, two items) is below the ₹30 target', () => {
    const p = computePnl(lines([['maggi_4pack', 1], ['cadbury_chocobakes', 1]]), 0);
    expect(p.delivery_fee).toBe(45);
    expect(p.fulfilment_cost).toBe(45);
    expect(p.net_contribution).toBeLessThan(30);
    expect(p.net_contribution).toBeCloseTo(22.34, 2);
  });

  it('RestockIQ state (₹249: Vaseline + Almonds added, ad revenue ₹12.50) reaches the ₹30 target', () => {
    const p = computePnl(
      lines([['maggi_4pack', 1], ['cadbury_chocobakes', 1], ['vaseline_42g', 1], ['almonds', 1]]),
      12.5,
    );
    expect(p.delivery_fee).toBe(0);
    expect(p.fulfilment_cost).toBe(51);
    expect(p.net_contribution).toBeGreaterThanOrEqual(30);
    expect(p.net_contribution).toBeCloseTo(32.39, 2);
  });

  it('charges the delivery fee only when subtotal is below ₹199 (no double counting)', () => {
    const below = computePnl(lines([['maggi_4pack', 1], ['cadbury_chocobakes', 1]]), 0);
    const above = computePnl(lines([['almonds', 4]]), 0);
    expect(below.delivery_fee).toBe(45);
    expect(above.delivery_fee).toBe(0);
  });

  it('fulfilment cost is 42 + 3 × (items − 1)', () => {
    expect(computePnl(lines([['almonds', 1]]), 0).fulfilment_cost).toBe(42);
    expect(computePnl(lines([['almonds', 5]]), 0).fulfilment_cost).toBe(54);
  });
});
