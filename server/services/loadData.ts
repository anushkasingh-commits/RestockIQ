// Loads the local mock data files once at startup and exposes simple lookups.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Bid, Persona, Sku } from '../types.js';

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');

// Reads one JSON file from server/data.
function readJson<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8')) as T;
}

export interface Purchase { sku_id: string; days_ago: number }
export interface Signal { type: string; query: string; category: string; sku_id: string; days_ago: number }
export interface HistoryFile { [userId: string]: { window_days: number; purchases: Purchase[]; recent_signals: Signal[] } }
export interface PriorsFile {
  [hostelId: string]: {
    room_group_sample: { room_members: number; category_repeat_counts: Record<string, number> };
    hostel_top_repeat_items: { sku_id: string; repeat_buyer_share: number }[];
  };
}
export interface AssumptionItem { key: string; label: string; value: number; unit: string; source: string; verified: boolean }

export const catalog: Sku[] = readJson<Sku[]>('catalog.json');
export const history: HistoryFile = readJson<HistoryFile>('student_history.json');
export const personas: Persona[] = readJson<Persona[]>('personas.json');
export const priors: PriorsFile = readJson<PriorsFile>('hostel_priors.json');
export const bids: Bid[] = readJson<Bid[]>('ad_bids.json');
export const assumptionItems: AssumptionItem[] = readJson<{ items: AssumptionItem[] }>('assumptions.json').items;
export const mcpToolMap = readJson<{ tools: Record<string, { server: string; real_name: string }> }>('../config/mcpToolMap.json').tools;

// Returns one catalog SKU by id, or undefined.
export function skuById(id: string): Sku | undefined {
  return catalog.find((s) => s.sku_id === id);
}

// Returns one economic constant from assumptions.json by key. Throws if the key is missing.
export function assumption(key: string): number {
  const item = assumptionItems.find((a) => a.key === key);
  if (!item) throw new Error(`Missing assumption: ${key}`);
  return item.value;
}
