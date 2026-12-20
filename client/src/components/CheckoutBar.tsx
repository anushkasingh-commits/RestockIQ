// Sticky bottom bar: delivery fee (struck through when free), platform fee, total and checkout button.
import type { AppView } from '../../../server/types';
import { inr } from '../format';
import Icon from './Icon';

interface Props {
  view: AppView;
  mode: 'solo' | 'roommate';
  onToggleMode: (mode: 'solo' | 'roommate') => void;
  onCheckout: () => void;
}

export default function CheckoutBar({ view, mode, onToggleMode, onCheckout }: Props) {
  return (
    <div className="space-y-2.5">
      <div role="radiogroup" aria-label="Cart mode" className="flex rounded-lg bg-canvas p-1 text-xs font-medium">
        {(['solo', 'roommate'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => onToggleMode(m)}
            className={`flex-1 rounded-md px-2 py-1.5 transition duration-300 ${mode === m ? 'bg-white text-ink shadow-sm' : 'text-muted'} ${m === 'roommate' && mode === m ? 'text-primary' : ''}`}
          >
            {m === 'solo' ? 'Solo Cart' : 'Roommate Restock Sync'}
          </button>
        ))}
      </div>
      <div className="space-y-0.5 text-[11px] text-muted">
        <div className="flex gap-2">
          <span>Delivery</span>
          <span className="num">
            {view.free_delivery ? (
              <><span className="line-through">{inr(view.delivery_fee_standard)}</span> <span className="font-semibold text-success">₹0</span></>
            ) : (
              <span>{inr(view.delivery_fee)}</span>
            )}
          </span>
        </div>
        <div className="num">Platform Fee: {inr(view.platform_fee, 2)}</div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] text-muted">Total</div>
          <div className="num text-lg font-bold text-ink">{inr(view.total, 2)}</div>
        </div>
        <button
          type="button"
          onClick={onCheckout}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          Proceed to Checkout
          <Icon name="arrow" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
