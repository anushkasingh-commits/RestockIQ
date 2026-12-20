// MCP Tools tab: four Swiggy server cards and the two edge-case simulator buttons.
import type { AppView } from '../../../server/types';

interface Props {
  view: AppView;
  disabled: boolean;
  onOos: () => void;
  onAffinity: () => void;
}

export default function McpToolsTab({ view, disabled, onOos, onAffinity }: Props) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
        <div className="mb-3 text-sm font-semibold">Connected Swiggy MCP Servers</div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {view.mcp_servers.map((srv) => (
            <div key={srv.name} className="rounded-xl border border-border p-3">
              <div className="text-sm font-semibold">{srv.name} MCP</div>
              <div className="num mt-1 flex items-center gap-1.5 text-xs text-muted">
                <span className={`inline-block h-2 w-2 rounded-full ${srv.status === 'up' ? 'bg-success' : 'bg-warn'}`} />
                {srv.tools} tools
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted">Tool counts follow the mockup. Real names are mapped in server/config/mcpToolMap.json (TBD).</p>
      </div>
      <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
        <div className="mb-3 text-sm font-semibold">Edge-Case Simulators</div>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={disabled} onClick={onOos} className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-canvas disabled:opacity-50">
            Simulate Dark-Store Stock-Out
          </button>
          <button type="button" disabled={disabled} onClick={onAffinity} className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-canvas disabled:opacity-50">
            Trigger Beauty Affinity Signal
          </button>
        </div>
      </div>
    </div>
  );
}
