// Roommate Restock Sync: shared room wishlist with roommate chips and a one-tap basket expansion.
import type { AppView } from '../../../server/types';
import { inr } from '../format';

interface Props {
  view: AppView;
  disabled: boolean;
  onAdd: (sku: string) => void;
  onAddAll: (skus: string[]) => void;
}

// Chip colours per roommate, so each name is easy to spot.
const CHIP: Record<string, string> = {
  Aarav: 'bg-affinityBg text-affinity',
  Riya: 'bg-fuchsia-50 text-fuchsia-700',
  Kabir: 'bg-warnBg text-warn',
};

export default function RoommateWishlist({ view, disabled, onAdd, onAddAll }: Props) {
  const total = view.roommate_wishlist.reduce((sum, i) => sum + i.price, 0);
  const allIn = view.roommate_wishlist.every((i) => i.in_cart);
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">Asynchronous Shared Room Wishlist</h3>
      <ul className="space-y-2">
        {view.roommate_wishlist.map((item) => (
          <li key={item.sku_id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm">{item.name}</span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${CHIP[item.roommate] ?? 'bg-canvas'}`}>{item.roommate}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="num text-sm font-semibold">{inr(item.price)}</span>
              <button
                type="button"
                disabled={disabled || item.in_cart}
                onClick={() => onAdd(item.sku_id)}
                className="rounded-lg border border-border px-2 py-1 text-xs font-medium hover:bg-canvas disabled:opacity-40"
              >
                {item.in_cart ? 'Added' : '+ Add'}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        disabled={disabled || allIn}
        onClick={() => onAddAll(view.roommate_wishlist.map((i) => i.sku_id))}
        className="mt-3 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        + Add All Room Staples ({inr(total)})
      </button>
    </section>
  );
}
