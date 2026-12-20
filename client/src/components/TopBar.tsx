// Top control bar: logo and subtitle, persona dropdown, MCP status pill and Reset Demo.
import type { AppView } from '../../../server/types';
import Icon from './Icon';

interface Props {
  view: AppView;
  onPersona: (id: string) => void;
  onReset: () => void;
}

// Colour and wording of the MCP status pill, per brief 3.1.
function statusClass(source: AppView['status']['source']): string {
  if (source === 'LIVE') return 'bg-successBg text-success';
  if (source === 'FALLBACK') return 'bg-warnBg text-warn';
  return 'bg-slate-100 text-slate-700';
}

function dotClass(source: AppView['status']['source']): string {
  return source === 'FALLBACK' ? 'bg-warn' : 'bg-success';
}

export default function TopBar({ view, onPersona, onReset }: Props) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-white px-5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
          <Icon name="basket" className="h-4 w-4" />
        </div>
        <div className="leading-tight">
          <div className="text-base font-semibold">Swiggy RestockIQ</div>
          <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted">Student commerce prototype</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <select
          aria-label="Persona"
          className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm"
          value={view.persona.persona_id}
          onChange={(e) => onPersona(e.target.value)}
        >
          {view.personas.map((p) => (
            <option key={p.persona_id} value={p.persona_id}>{p.label}</option>
          ))}
        </select>
        <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${statusClass(view.status.source)}`}>
          <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${dotClass(view.status.source)}`} />
          {view.status.label}
        </span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-medium hover:bg-canvas"
        >
          <Icon name="refresh" className="h-3.5 w-3.5" />
          Reset Demo
        </button>
      </div>
    </header>
  );
}
