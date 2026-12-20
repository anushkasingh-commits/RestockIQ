// Live MCP trace: newest first, green SUCCESS pills, amber FALLBACK/RECALIBRATED/SUBSTITUTED, click to expand JSON.
import { useState } from 'react';
import type { TraceEntry } from '../../../server/types';

const PILL: Record<TraceEntry['status'], string> = {
  SUCCESS: 'bg-successBg text-success',
  FALLBACK: 'bg-warnBg text-warn',
  RECALIBRATED: 'bg-warnBg text-warn',
  SUBSTITUTED: 'bg-warnBg text-warn',
};

function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function TracePanel({ trace }: { trace: TraceEntry[] }) {
  const [openId, setOpenId] = useState<number | null>(null);
  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Telemetry · live</div>
          <div className="text-sm font-semibold">Live MCP Tool Execution Trace</div>
        </div>
        <span className="num shrink-0 rounded-full bg-canvas px-2.5 py-1 text-[11px] text-muted">{trace.length} events</span>
      </div>
      {trace.length === 0 && (
        <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted">
          No trace yet. Make a cart change or simulate a signal to see tool calls.
        </div>
      )}
      <ul className="max-h-[340px] space-y-1.5 overflow-y-auto font-mono text-[11px]">
        {trace.map((t) => {
          const open = openId === t.id;
          return (
            <li key={t.id} className="rounded-lg border border-border">
              <button type="button" onClick={() => setOpenId(open ? null : t.id)} className="flex w-full items-start gap-2 px-2.5 py-2 text-left hover:bg-canvas">
                <span className={`mt-px shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${PILL[t.status]}`}>{t.status}</span>
                <span className="min-w-0 flex-1 font-sans text-xs leading-snug text-ink">{t.response_summary}</span>
                <span className="num shrink-0 text-[10px] text-muted">{clock(t.timestamp)}</span>
              </button>
              {open && (
                <div className="border-t border-border bg-canvas p-2.5">
                  <div className="mb-1 text-[10px] text-muted">{t.server} • {t.tool} • {new Date(t.timestamp).toLocaleTimeString('en-IN')}</div>
                  <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-all text-[10px] leading-relaxed">
                    {JSON.stringify({ args: t.args, raw_payload: t.raw_payload }, null, 2)}
                  </pre>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {trace.length > 0 && <div className="mt-2 text-[11px] text-muted">Select a row to inspect its JSON payload.</div>}
    </div>
  );
}
