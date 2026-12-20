// Cart rows with name, price and a quantity stepper, plus the subtotal line.
import type { AppView } from '../../../server/types';
import { inr } from '../format';

interface Props {
  view: AppView;
  onQty: (sku: string, delta: number) => void;
  disabled: boolean;
}

export default function CartList({ view, onQty, disabled }: Props) {
  const items = view.cart.reduce((n, line) => n + line.qty, 0);
  return (
    <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-semibold">Swiggy Instamart — Cart</div>
        <span className="num text-xs text-muted">{items} {items === 1 ? 'item' : 'items'}</span>
      </div>
      <ul className="space-y-2">
        {view.cart.map((line) => (
          <li key={line.sku_id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-2.5 py-2 text-sm">
            <div className="min-w-0">
              <div className="font-medium leading-snug">{line.name}</div>
              <div className="num text-xs text-muted">{inr(line.price)}</div>
            </div>
            <div className="flex shrink-0 items-center rounded-lg border border-border">
              <button type="button" aria-label={`Decrease ${line.name}`} disabled={disabled} onClick={() => onQty(line.sku_id, -1)} className="px-2.5 py-1 hover:bg-canvas disabled:opacity-40">−</button>
              <span className="num w-7 text-center">{line.qty}</span>
              <button type="button" aria-label={`Increase ${line.name}`} disabled={disabled} onClick={() => onQty(line.sku_id, 1)} className="px-2.5 py-1 hover:bg-canvas disabled:opacity-40">+</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex justify-between border-t border-border pt-2 text-sm">
        <span className="text-muted">Subtotal</span>
        <span className="num font-semibold">{inr(view.subtotal)}</span>
      </div>
    </div>
  );
}
