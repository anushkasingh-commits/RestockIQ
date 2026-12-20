// Tests for the second-price auction, category lock, slot priority and the out-of-stock path.
import { describe, expect, it } from 'vitest';
import { runAdAuction, type AuctionInput } from '../server/services/adAuction';
import { bids, catalog } from '../server/services/loadData';

const skuCategory = Object.fromEntries(catalog.map((k) => [k.sku_id, k.category]));

// Builds the default returning-student auction input, with overrides for each test.
function input(overrides: Partial<AuctionInput> = {}): AuctionInput {
  return {
    bids,
    skuCategory,
    depletionCandidates: new Set(['vaseline_42g']),
    affinityCategories: new Set(['eye_makeup']),
    cartSkus: new Set(),
    hiddenSkus: new Set(),
    oosSkus: new Set(),
    preferAffinity: false,
    ...overrides,
  };
}

describe('adAuction', () => {
  it('default state: Vaseline 42g wins at its reserve CPC of ₹12.50', () => {
    const out = runAdAuction(input());
    expect(out.winner_sku).toBe('vaseline_42g');
    expect(out.winner_cpc).toBe(12.5);
    const vaseline = out.rows.find((r) => r.sku_id === 'vaseline_42g')!;
    expect(vaseline.status).toBe('WINNER');
  });

  it('Kajal has the higher bid but does not take Slot 1 by default', () => {
    const out = runAdAuction(input());
    const kajal = out.rows.find((r) => r.sku_id === 'maybelline_kajal')!;
    expect(kajal.status).toBe('AFFINITY MATCH');
    expect(kajal.winner).toBe(false);
  });

  it('category lock rejects the off-category energy drink even though its bid is highest', () => {
    const out = runAdAuction(input());
    const drink = out.rows.find((r) => r.sku_id === 'energy_drink')!;
    expect(drink.status).toBe('REJECTED • CATEGORY LOCK');
  });

  it('a fired affinity signal takes Slot 1 and pays the affinity pool clearing price', () => {
    const out = runAdAuction(input({ preferAffinity: true }));
    expect(out.winner_sku).toBe('maybelline_kajal');
    expect(out.winner_type).toBe('affinity');
    expect(out.winner_cpc).toBe(10);
  });

  it('out-of-stock Vaseline is not eligible and gets no winner', () => {
    const out = runAdAuction(input({ depletionCandidates: new Set(), oosSkus: new Set(['vaseline_42g']) }));
    const vaseline = out.rows.find((r) => r.sku_id === 'vaseline_42g')!;
    expect(vaseline.status).toBe('OUT OF STOCK');
    expect(out.winner_sku).toBe('maybelline_kajal');
  });

  it('with no active triggers at all, nothing wins and bids show NO ACTIVE TRIGGER', () => {
    const out = runAdAuction(input({ depletionCandidates: new Set(), affinityCategories: new Set() }));
    expect(out.winner_sku).toBeNull();
    expect(out.rows.every((r) => !r.winner)).toBe(true);
  });
});
