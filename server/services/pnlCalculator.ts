// Per-order contribution: gross margin + platform fee + delivery fee + ad revenue − fulfilment cost (brief 6.5).
import { assumption } from './loadData.js';
import type { PnlBreakdown } from '../types.js';
import { round2 } from './depletionEngine.js';

export interface PnlLine { price: number; qty: number; gross_margin_pct: number }

// Computes the contribution breakdown for a cart. Delivery fee is income only when charged.
export function computePnl(lines: PnlLine[], adRevenue: number): PnlBreakdown {
  const threshold = assumption('free_delivery_threshold');
  const deliveryFeeAmount = assumption('delivery_fee');
  const platformFee = assumption('platform_fee');
  const fulfilmentBase = assumption('fulfilment_base');
  const perExtraItem = assumption('fulfilment_per_extra_item');
  const target = assumption('contribution_target');

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.qty, 0);
  const grossMarginSum = lines.reduce((sum, l) => sum + l.price * l.qty * l.gross_margin_pct, 0);
  const deliveryFee = subtotal < threshold ? deliveryFeeAmount : 0;
  const fulfilmentCost = fulfilmentBase + perExtraItem * Math.max(0, itemCount - 1);
  const net = grossMarginSum + platformFee + deliveryFee + adRevenue - fulfilmentCost;

  return {
    gross_margin_sum: round2(grossMarginSum),
    platform_fee: platformFee,
    delivery_fee: deliveryFee,
    ad_revenue: round2(adRevenue),
    fulfilment_cost: fulfilmentCost,
    net_contribution: round2(net),
    item_count: itemCount,
    target,
  };
}
