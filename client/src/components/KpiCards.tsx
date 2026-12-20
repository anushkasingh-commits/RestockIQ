// Row 1: four KPI cards. Values update live from the cart.
import type { ReactNode } from 'react';
import type { AppView } from '../../../server/types';
import { inr } from '../format';
import Icon, { type IconName } from './Icon';

function Kpi({ icon, label, badge, value, sub }: { icon: IconName; label: string; badge?: ReactNode; value: ReactNode; sub: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-white p-3.5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon name={icon} className="h-3.5 w-3.5" />
        </span>
        <span className="text-xs font-medium text-muted">{label}</span>
      </div>
      {badge && <div className="mt-2">{badge}</div>}
      <div className="num mt-2 text-2xl font-bold">{value}</div>
      <div className="num mt-0.5 text-xs text-muted">{sub}</div>
    </div>
  );
}

export default function KpiCards({ view }: { view: AppView }) {
  const k = view.kpis;
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Kpi
        icon="trend"
        label="AOV Lift"
        value={`+${k.aov_lift_pct}%`}
        sub={k.aov_lift_pct === 0 ? `(${inr(view.baseline_subtotal)})` : `• ${inr(view.baseline_subtotal)} → ${inr(view.subtotal)}`}
      />
      <Kpi
        icon="box"
        label="Private-Label Retention"
        badge={
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${k.private_label_in_cart ? 'bg-successBg text-success' : 'bg-canvas text-muted'}`}>
            {k.private_label_in_cart ? 'Private label in cart' : 'No PL item yet'}
          </span>
        }
        value={`${k.retention_multiplier}x`}
        sub="12-month stickiness (illustrative)"
      />
      <Kpi icon="sparkle" label="Ad Margin" value={`${Math.round(k.ad_margin * 100)}%`} sub={`+${inr(k.ad_revenue, 2)} simulated CPC`} />
      <Kpi icon="bolt" label="Extra Promo Burn" value={inr(k.promo_burn)} sub="Zero incremental discount funding." />
    </div>
  );
}
