// Grouped bar chart: standard ₹135 basket vs the live RestockIQ cart, for basket value and net contribution.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AppView } from '../../../server/types';
import { inr } from '../format';

export default function ChartCompare({ view }: { view: AppView }) {
  const data = view.chart.map((row) => ({ metric: row.metric, Standard: row.standard, RestockIQ: row.restockiq }));
  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-white p-4 shadow-sm">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Basket value · live</div>
      <div className="text-sm font-semibold">Checkout Basket &amp; Contribution Comparison</div>
      <div className="mb-1 mt-1 flex gap-3 text-[11px] text-muted">
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-slate-400" />Standard</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-primary" />RestockIQ</span>
      </div>
      <div className="mb-2 text-xs text-muted">Standard checkout ({inr(view.baseline_subtotal)} cart) vs RestockIQ live cart. Illustrative.</div>
      <div className="min-h-[220px] flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#686B78' }} />
            <YAxis tick={{ fontSize: 11, fill: '#686B78' }} tickFormatter={(v: number) => `₹${v}`} width={48} />
            <Tooltip formatter={(v: number) => `₹${v.toFixed(2)}`} />
            <Bar dataKey="Standard" fill="#9CA3AF" radius={[4, 4, 0, 0]} />
            <Bar dataKey="RestockIQ" fill="#FC8019" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
