// Assumptions & Sources: every economic figure, its source, and whether it is verified. All marked illustrative.
import { useState } from 'react';
import type { AppView } from '../../../server/types';

export default function AssumptionsPanel({ view }: { view: AppView }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-left">
        <div>
          <div className="text-sm font-semibold">Assumptions &amp; Sources</div>
          <div className="text-xs text-warn">Illustrative — verify before pitching.</div>
        </div>
        <span className="text-sm text-muted">{open ? 'Hide' : 'Show'}</span>
      </button>
      {open && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-3 font-medium">Figure</th>
                <th className="py-2 pr-3 font-medium">Value</th>
                <th className="py-2 pr-3 font-medium">Source</th>
                <th className="py-2 font-medium">Verified</th>
              </tr>
            </thead>
            <tbody>
              {view.assumptions.map((a) => (
                <tr key={a.key} className="border-b border-border align-top last:border-0">
                  <td className="py-2 pr-3">{a.label}</td>
                  <td className="num py-2 pr-3 font-semibold">{a.value} <span className="font-normal text-muted">{a.unit}</span></td>
                  <td className="py-2 pr-3 text-muted">{a.source}</td>
                  <td className="py-2"><span className="rounded-full bg-warnBg px-2 py-0.5 text-[10px] font-semibold text-warn">{a.verified ? 'Yes' : 'No'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
