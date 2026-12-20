// Split-screen shell: top bar, phone-sized shopping screen on the left, live inspector on the right.
import { useState } from 'react';
import { useAppState } from './state/appState';
import TopBar from './components/TopBar';
import MobilePreview from './components/MobilePreview';
import CartList from './components/CartList';
import ThresholdMeter from './components/ThresholdMeter';
import SmartFillDrawer from './components/SmartFillDrawer';
import RoommateWishlist from './components/RoommateWishlist';
import CheckoutBar from './components/CheckoutBar';
import CheckoutModal from './components/CheckoutModal';
import OverviewTab from './components/OverviewTab';
import McpToolsTab from './components/McpToolsTab';
import AdCampaignsTab from './components/AdCampaignsTab';
import CohortTab from './components/CohortTab';
import AssumptionsPanel from './components/AssumptionsPanel';

type Tab = 'overview' | 'mcp' | 'ads' | 'cohort';
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'mcp', label: 'MCP Tools' },
  { id: 'ads', label: 'Ad Campaigns' },
  { id: 'cohort', label: 'Cohort Insights' },
];

export default function App() {
  const app = useAppState();
  const [tab, setTab] = useState<Tab>('overview');
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  if (!app.view) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-muted">
        {app.error ? `Could not reach the RestockIQ API: ${app.error}` : 'Loading RestockIQ…'}
      </div>
    );
  }
  const view = app.view;
  const busy = app.busy;

  return (
    <div className="flex h-screen flex-col">
      <TopBar view={view} onPersona={app.loadPersona} onReset={() => { setTab('overview'); app.reset(); }} />
      <div className="flex min-h-0 flex-1">
        <section className="flex w-[38%] min-w-[380px] flex-col border-r border-border bg-canvas">
          <MobilePreview
            footer={
              <CheckoutBar
                view={view}
                mode={view.mode}
                onToggleMode={app.setMode}
                onCheckout={() => setCheckoutOpen(true)}
              />
            }
          >
            <CartList view={view} onQty={app.changeQty} disabled={busy} />
            <ThresholdMeter view={view} />
            {view.mode === 'solo' ? (
              <SmartFillDrawer view={view} disabled={busy} onAdd={app.addToCart} onSnooze={app.snooze} />
            ) : (
              <RoommateWishlist view={view} disabled={busy} onAdd={app.addToCart} onAddAll={app.addRoomStaples} />
            )}
          </MobilePreview>
        </section>

        <section className="flex min-w-0 flex-1 flex-col overflow-y-auto p-5">
          <div className="mb-4 border-b border-border">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Executive view</div>
            <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="pb-2 text-xl font-bold">Swiggy Business Impact &amp; Live MCP Inspector</h1>
            <nav className="flex gap-4" aria-label="Inspector tabs">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`-mb-px border-b-2 pb-2 text-sm font-medium transition duration-300 ${
                    tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>
            </div>
          </div>
          {app.error && (
            <div className="mb-4 rounded-lg border border-warn/30 bg-warnBg px-4 py-2 text-sm text-warn">{app.error}</div>
          )}
          <div className="space-y-4">
            {tab === 'overview' && <OverviewTab view={view} />}
            {tab === 'mcp' && (
              <McpToolsTab
                view={view}
                disabled={busy}
                onOos={app.simulateOos}
                onAffinity={app.simulateAffinity}
              />
            )}
            {tab === 'ads' && <AdCampaignsTab view={view} />}
            {tab === 'cohort' && <CohortTab view={view} />}
            <AssumptionsPanel view={view} />
          </div>
        </section>
      </div>
      {checkoutOpen && <CheckoutModal view={view} onClose={() => setCheckoutOpen(false)} />}
    </div>
  );
}
