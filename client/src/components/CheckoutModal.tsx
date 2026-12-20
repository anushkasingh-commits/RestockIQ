// Demo-only checkout confirmation. Nothing is sent anywhere.
import type { AppView } from '../../../server/types';
import { inr } from '../format';

interface Props {
  view: AppView;
  onClose: () => void;
}

export default function CheckoutModal({ view, onClose }: Props) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="checkout-title" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-warn">Demo only — no real order placed.</div>
        <h2 id="checkout-title" className="mb-3 text-lg font-semibold">Checkout summary</h2>
        <ul className="mb-3 space-y-1 text-sm">
          {view.cart.map((l) => (
            <li key={l.sku_id} className="flex justify-between">
              <span>{l.name} × {l.qty}</span>
              <span className="num">{inr(l.price * l.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-border pt-3 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span className="num">{inr(view.subtotal)}</span></div>
          <div className="flex justify-between"><span>Delivery fee</span><span className="num">{inr(view.delivery_fee)}</span></div>
          <div className="flex justify-between"><span>Platform fee</span><span className="num">{inr(view.platform_fee, 2)}</span></div>
          <div className="flex justify-between font-semibold"><span>Total</span><span className="num">{inr(view.total, 2)}</span></div>
        </div>
        <div className="mt-3 rounded-lg bg-canvas p-3 text-xs text-muted">
          Illustrative per-order contribution: <span className="num font-semibold text-ink">{inr(view.pnl.net_contribution, 2)}</span> against a ₹{view.pnl.target} target (figures are illustrative — verify before pitching).
        </div>
        <button type="button" onClick={onClose} className="mt-4 w-full rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-canvas">
          Close and return to the app
        </button>
      </div>
    </div>
  );
}
