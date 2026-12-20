// Free-delivery progress bar: orange below ₹199, green with "Free Delivery Unlocked" at or above it.
import type { AppView } from '../../../server/types';
import { inr, widthClass } from '../format';
import Icon from './Icon';

export default function ThresholdMeter({ view }: { view: AppView }) {
  const pct = Math.min(100, (view.subtotal / view.threshold) * 100);
  if (view.free_delivery) {
    return (
      <div className="rounded-xl border border-success/30 bg-successBg p-3 text-sm text-success">
        <div className="num font-semibold">✓ Free Delivery Unlocked</div>
        <div className="num text-xs">{inr(view.subtotal)} / {inr(view.threshold)}</div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
          <div className="h-full w-full rounded-full bg-success transition-all duration-300" />
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon name="sparkle" className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="num text-sm font-semibold">{inr(view.subtotal)} / {inr(view.threshold)}</div>
          <div className="num text-xs text-muted">Add {inr(view.gap)} for Free Delivery</div>
        </div>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-canvas">
        <div className={`h-full rounded-full bg-primary transition-all duration-300 ${widthClass(pct)}`} />
      </div>
    </div>
  );
}
