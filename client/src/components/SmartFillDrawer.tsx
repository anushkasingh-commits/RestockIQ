// Smart Fill: up to three governed cards (Sponsored, Private Label, Routine). Snooze animates out before the API call.
import { useState } from 'react';
import type { AppView, SmartFillCard } from '../../../server/types';
import { inr } from '../format';
import Icon, { type IconName } from './Icon';

interface Props {
  view: AppView;
  disabled: boolean;
  onAdd: (sku: string) => void;
  onSnooze: (sku: string, reason: 'snooze' | 'already_have') => void;
}

// Slot 1 is the governed sponsored/depletion pick, slot 2 private label, slot 3 routine.
const SLOT_ICON: Record<SmartFillCard['slot'], IconName> = { 1: 'sparkle', 2: 'box', 3: 'leaf' };
const SLOT_TAG: Record<SmartFillCard['slot'], string | null> = { 1: null, 2: 'Private Label', 3: 'Routine' };

export default function SmartFillDrawer({ view, disabled, onAdd, onSnooze }: Props) {
  const [leaving, setLeaving] = useState<Record<string, boolean>>({});

  // Plays the 300ms exit animation, then tells the server.
  const dismiss = (card: SmartFillCard, reason: 'snooze' | 'already_have') => {
    setLeaving((l) => ({ ...l, [card.sku_id]: true }));
    window.setTimeout(() => {
      setLeaving((l) => ({ ...l, [card.sku_id]: false }));
      onSnooze(card.sku_id, reason);
    }, 300);
  };

  return (
    <section>
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">RestockIQ Smart Fill</div>
      <h3 className="mb-0.5 text-sm font-semibold">Smart Fill</h3>
      <p className="mb-2.5 text-xs text-muted">{view.smart_fill.header}</p>
      {view.smart_fill.cards.length === 0 && (
        <div className="rounded-xl border border-dashed border-border p-3 text-center text-xs text-muted">
          No eligible picks right now. Your cart is already well matched.
        </div>
      )}
      <ul className="space-y-2">
        {view.smart_fill.cards.map((card) => {
          const tag = card.sponsored ? 'Sponsored' : SLOT_TAG[card.slot];
          return (
            <li
              key={card.sku_id}
              className={`rounded-xl border bg-white p-3 shadow-sm transition duration-300 ${
                leaving[card.sku_id] ? 'translate-x-4 opacity-0' : 'translate-x-0 opacity-100'
              } ${card.sponsored ? 'border-affinity/40' : 'border-border'}`}
            >
              <div className="flex gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    card.sponsored ? 'bg-affinityBg text-affinity' : 'bg-canvas text-ink'
                  }`}
                >
                  <Icon name={SLOT_ICON[card.slot]} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {tag && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          card.sponsored ? 'bg-affinityBg text-affinity' : 'bg-canvas text-muted'
                        }`}
                      >
                        {tag}
                      </span>
                    )}
                    {card.substituted && (
                      <span className="rounded-full bg-warnBg px-2 py-0.5 text-[10px] font-semibold text-warn">In-Stock Swap</span>
                    )}
                  </div>
                  <div className="mt-1 flex items-start justify-between gap-2">
                    <div className="min-w-0 text-sm font-medium leading-snug">{card.name}</div>
                    <div className="num shrink-0 text-sm font-semibold">{inr(card.price)}</div>
                  </div>
                  <div className="text-xs text-muted">{card.pack_size}</div>
                  <div className="mt-0.5 text-xs text-muted">{card.badge}</div>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onAdd(card.sku_id)}
                  className="whitespace-nowrap rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  + Add
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => dismiss(card, 'snooze')}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-canvas disabled:opacity-50"
                >
                  <Icon name="clock" className="h-3 w-3" />
                  Snooze 14d
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => dismiss(card, 'already_have')}
                  className="whitespace-nowrap rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-canvas disabled:opacity-50"
                >
                  Already Have It
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
