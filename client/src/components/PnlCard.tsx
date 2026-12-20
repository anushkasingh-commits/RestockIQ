// Row 2: live per-order contribution against the ₹30 break-even target, with the formula in a tooltip.
import type { AppView } from '../../../server/types';
import { inr, widthClass } from '../format';

export default function PnlCard({ view }: { view: AppView }) {
  const p = view.pnl;
  const net = Math.max(0, p.net_contribution);
  const scaleMax = Math.max(60, Math.ceil((net + 5) / 10) * 10);
  const fillPct = (net / scaleMax) * 100;
  const markerPct = (p.target / scaleMax) * 100;
  const good = p.net_contribution >= p.target;
  const chip = 'rounded-lg border border-border bg-canvas px-3 py-2 text-xs';
  return (
    <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Unit economics · live</div>
          <div className="text-sm font-semibold">Live Per-Order Contribution</div>
          <div className="text-xs text-muted">Illustrative figures — verify before pitching.</div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${good ? 'bg-successBg text-success' : 'bg-warnBg text-warn'}`}>
            {good ? 'On target' : 'Below target'}
          </span>
          <div className="group relative">
            <span className="flex h-6 w-6 cursor-help items-center justify-center rounded-full border border-border text-xs text-muted">?</span>
            <div className="invisible absolute right-0 z-10 mt-2 w-80 rounded-lg border border-border bg-white p-3 text-[11px] leading-relaxed text-ink shadow-sm group-hover:visible">
              <div className="mb-1 font-semibold">Net Contribution = Σ(item_price × gross_margin_pct) + platform fee + delivery fee + ad revenue − fulfilment cost</div>
              <div className="font-mono text-[10px]">fulfilment_cost = 42 + 3 × max(0, items − 1)</div>
              <div className="mt-1">Delivery fee counts only when the subtotal is below ₹199. Ad revenue is the simulated CPC of a sponsored item once added.</div>
            </div>
          </div>
        </div>
      </div>
      <div className="relative mb-1 h-4 overflow-hidden rounded-full bg-canvas">
        <div className={`h-full rounded-full transition-all duration-300 ${good ? 'bg-success' : 'bg-warn'} ${widthClass(fillPct)}`} />
        <div className={`absolute left-0 top-0 h-full ${widthClass(markerPct)}`}><div className="absolute right-0 top-0 h-full border-r-2 border-dashed border-ink" /></div>
      </div>
      {/* The target label sits inside the same width wrapper as the marker, so it always tracks the tick. */}
      <div className="relative mb-3 h-4 text-[11px] text-muted">
        <span className="absolute left-0 top-0">₹0</span>
        <div className={`absolute left-0 top-0 h-full ${widthClass(markerPct)}`}>
          <span className="num absolute right-0 top-0 whitespace-nowrap">₹{p.target} Swiggy break-even target</span>
        </div>
        <span className="num absolute right-0 top-0">{inr(scaleMax)}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className={chip}><div className="text-muted">Gross Margin</div><div className="num font-semibold">{inr(p.gross_margin_sum, 2)}</div></div>
        <div className={chip}><div className="text-muted">Platform Fee</div><div className="num font-semibold">+{inr(p.platform_fee, 2)}</div></div>
        <div className={chip}><div className="text-muted">Delivery Fee</div><div className="num font-semibold">+{inr(p.delivery_fee, 2)}</div></div>
        <div className={chip}><div className="text-muted">Ad Revenue</div><div className="num font-semibold">+{inr(p.ad_revenue, 2)}</div></div>
        <div className={chip}><div className="text-muted">Fulfilment Cost</div><div className="num font-semibold">−{inr(p.fulfilment_cost, 2)}</div></div>
      </div>
      <div className={`num mt-3 text-lg font-semibold ${good ? 'text-success' : 'text-warn'}`}>
        = Net Contribution per Order: {inr(p.net_contribution, 2)}
      </div>
    </div>
  );
}
