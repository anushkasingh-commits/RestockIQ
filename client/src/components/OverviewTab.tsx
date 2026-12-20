// Overview tab: KPI row, live contribution card, then trace and comparison chart side by side.
import type { AppView } from '../../../server/types';
import KpiCards from './KpiCards';
import PnlCard from './PnlCard';
import TracePanel from './TracePanel';
import ChartCompare from './ChartCompare';

export default function OverviewTab({ view }: { view: AppView }) {
  return (
    <div className="space-y-4">
      <KpiCards view={view} />
      <PnlCard view={view} />
      <div className="grid gap-4 xl:grid-cols-[55fr_45fr]">
        <TracePanel trace={view.trace} />
        <ChartCompare view={view} />
      </div>
    </div>
  );
}
