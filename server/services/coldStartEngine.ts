// Picks the cold-start tier for a persona: personal history, then room priors, then hostel priors.
import type { Persona } from '../types.js';
import { history, priors } from './loadData.js';

export type Tier = 1 | 2 | 3;

// Waterfall: Tier 1 if history exists, else Tier 2 if room linked, else Tier 3.
export function resolveTier(persona: Persona): Tier {
  const hasHistory = persona.has_history && (history[persona.user_id]?.purchases.length ?? 0) > 0;
  if (hasHistory) return 1;
  if (persona.room_linked) return 2;
  return 3;
}

// Tier-2 priors: category-level repeat counts across linked room members. Never item-level individual data.
export function roomCategoryShare(hostelId: string): { members: number; share: Record<string, number> } {
  const sample = priors[hostelId].room_group_sample;
  const share: Record<string, number> = {};
  for (const [cat, count] of Object.entries(sample.category_repeat_counts)) {
    share[cat] = Math.min(1, count / sample.room_members);
  }
  return { members: sample.room_members, share };
}

// Tier-3 priors: top repeat items for the hostel catchment (aggregated shares only).
export function hostelItemShare(hostelId: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of priors[hostelId].hostel_top_repeat_items) out[item.sku_id] = item.repeat_buyer_share;
  return out;
}
