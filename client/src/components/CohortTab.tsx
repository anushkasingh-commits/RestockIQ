// Cohort Insights: depletion ratio per history item (green <0.6, amber 0.6–0.85, red ≥0.85), plus excluded non-consumables.
import type { AppView } from '../../../server/types';
import { widthClass } from '../format';

// Bar colour by depletion ratio band from brief 3.3.
function barColor(ratio: number): string {
  if (ratio >= 0.85) return 'bg-red-500';
  if (ratio >= 0.6) return 'bg-warn';
  return 'bg-success';
}

export default function CohortTab({ view }: { view: AppView }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
        <div className="mb-1 text-sm font-semibold">Depletion by History Item</div>
        <div className="mb-3 text-xs text-muted">Fill = days since last purchase ÷ cycle length (volume-normalised).</div>
        {view.cohort.length === 0 && (
          <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted">
            No personal history for this persona. Cold-start tiers 2 and 3 use aggregated priors only.
          </div>
        )}
        <ul className="space-y-3">
          {view.cohort.map((row) => {
            const pct = Math.min(100, row.ratio * 100);
            return (
              <li key={row.sku_id}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium">{row.name}</span>
                  <span className="num text-muted">{row.days_elapsed}d of {row.cycle_days}d • {row.ratio.toFixed(2)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-canvas">
                  <div className={`h-full rounded-full transition-all duration-300 ${barColor(row.ratio)} ${widthClass(pct)}`} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="rounded-xl border border-border bg-canvas p-4 text-sm text-muted">
        <div className="mb-1 font-semibold text-ink">Excluded Non-Consumables</div>
        {view.excluded_non_consumables.length > 0 ? view.excluded_non_consumables.join(', ') : 'None for this persona.'}
      </div>
    </div>
  );
}
