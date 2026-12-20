// Second-price CPC auction with category locking. Two pools (depletion, affinity), one sponsored slot.
import { round2 } from './depletionEngine.js';
import { assumption } from './loadData.js';
import type { AuctionRow, Bid } from '../types.js';

export interface AuctionInput {
  bids: Bid[];
  skuCategory: Record<string, string>; // sku_id -> category, for every bid SKU
  depletionCandidates: Set<string>; // SKUs flagged as replenishment candidates, in stock, not hidden
  affinityCategories: Set<string>; // categories from signals in the last 14 days
  cartSkus: Set<string>;
  hiddenSkus: Set<string>; // snoozed
  oosSkus: Set<string>;
  preferAffinity: boolean; // a live affinity signal fired this session outranks depletion for slot 1
}

export interface AuctionOutput {
  rows: AuctionRow[];
  winner_sku: string | null;
  winner_cpc: number | null;
  winner_type: 'depletion' | 'affinity' | null;
}

// Runs the auction and returns one row per bid with a status. The Ad Campaigns table is derived from this.
export function runAdAuction(input: AuctionInput): AuctionOutput {
  const floor = assumption('ad_cpc_floor');
  const depletionCategories = new Set(
    [...input.depletionCandidates].map((sku) => input.skuCategory[sku]).filter(Boolean),
  );
  const activeTypeCategories = {
    depletion: depletionCategories,
    affinity: input.affinityCategories,
  };

  // Eligibility per bid, before pool ranking.
  const eligible = (bid: Bid): boolean => {
    if (input.cartSkus.has(bid.sku_id) || input.hiddenSkus.has(bid.sku_id) || input.oosSkus.has(bid.sku_id)) return false;
    if (bid.trigger_type === 'depletion') return input.depletionCandidates.has(bid.sku_id) && bid.category === input.skuCategory[bid.sku_id];
    return input.affinityCategories.has(bid.category);
  };

  const pool = (type: 'depletion' | 'affinity') =>
    input.bids.filter((b) => b.trigger_type === type && eligible(b)).sort((a, b) => b.bid - a.bid);

  const depletionPool = pool('depletion');
  const affinityPool = pool('affinity');

  // Second-price: winner pays the second-highest eligible bid in its pool, floored; sole bidder pays its reserve.
  const clearingPrice = (poolBids: Bid[]): number | null => {
    if (poolBids.length === 0) return null;
    if (poolBids.length === 1) return round2(poolBids[0].reserve_cpc);
    return round2(Math.max(floor, poolBids[1].bid));
  };
  const depletionWinner = depletionPool[0] ?? null;
  const affinityWinner = affinityPool[0] ?? null;

  // Slot 1 priority: fired affinity > depletion > affinity (natural fallback).
  let sponsored: Bid | null = null;
  if (input.preferAffinity && affinityWinner) sponsored = affinityWinner;
  else if (depletionWinner) sponsored = depletionWinner;
  else if (affinityWinner) sponsored = affinityWinner;

  const winnerPool = sponsored?.trigger_type === 'affinity' ? affinityPool : depletionPool;
  const winnerCpc = sponsored ? clearingPrice(winnerPool) : null;

  const rows: AuctionRow[] = input.bids.map((bid) => {
    const isWinner = sponsored !== null && bid.sku_id === sponsored.sku_id;
    const typeLabel = bid.trigger_type === 'depletion' ? 'Day 29 Depletion' : 'Eyelashes Affinity';
    let status: string;
    if (input.cartSkus.has(bid.sku_id)) status = 'IN CART';
    else if (input.hiddenSkus.has(bid.sku_id)) status = 'HIDDEN • SNOOZED';
    else if (input.oosSkus.has(bid.sku_id)) status = 'OUT OF STOCK';
    else if (isWinner) status = 'WINNER';
    else if (eligible(bid)) status = bid.trigger_type === 'depletion' ? 'DEPLETION MATCH' : 'AFFINITY MATCH';
    else {
      const active = activeTypeCategories[bid.trigger_type];
      status = active.size > 0 && !active.has(bid.category) ? 'REJECTED • CATEGORY LOCK' : 'NO ACTIVE TRIGGER';
    }
    return {
      auction_name: bid.auction_name,
      sku_id: bid.sku_id,
      type: typeLabel,
      price: isWinner && winnerCpc !== null ? winnerCpc : round2(bid.bid),
      status,
      winner: isWinner,
    };
  });

  return {
    rows,
    winner_sku: sponsored?.sku_id ?? null,
    winner_cpc: winnerCpc,
    winner_type: sponsored?.trigger_type ?? null,
  };
}
