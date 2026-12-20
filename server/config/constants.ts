// Ranking weights and demo constants. Money figures live in server/data/assumptions.json instead.
export const RANK_WEIGHTS = {
  // Depletion-engine ranking (brief 6.1)
  gap_fit: 0.35,
  margin_score: 0.30,
  private_label_bonus: 0.20,
  depletion_urgency: 0.15,
};

export const EMA_OLD_WEIGHT = 0.7; // brief 6.2: cycle_new = 0.7 * old + 0.3 * observed
export const EMA_NEW_WEIGHT = 0.3;
export const CANDIDATE_THRESHOLD = 0.85; // depletion_ratio at which an item becomes a replenishment candidate
export const MAX_SMART_FILL_PRICE = 120; // brief 5: never show a card priced above this
export const MIN_MARGIN_PCT = 0.18; // brief 5: exclude thin-margin commodities
export const RECENT_HOURS_EXCLUDED = 48; // brief 5: exclude items bought in the last 48 hours
export const SIGNAL_WINDOW_DAYS = 14; // brief 6.3: affinity signal window
export const SNOOZE_DAYS = 14;
export const MCP_TIMEOUT_MS = 3000; // brief 7.2
export const DEFAULT_HOSTEL_ID = 'HOSTEL_C';
export const DARK_STORE_ID = 'DS_CAMPUS_03';

// Short labels used in trace headlines, matching the brief's wording.
export const SHORT_LABELS: Record<string, string> = {
  vaseline_42g: 'Vaseline 42g',
  vaseline_100g: 'Vaseline 100g',
  maybelline_kajal: 'Maybelline Kajal',
  energy_drink: 'Generic Energy Drink',
  almonds: 'Swiggy Essentials Almonds',
  multivitamin_sachets: 'Multivitamin Sachets',
};
