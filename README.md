# Swiggy RestockIQ — Student Commerce Prototype

RestockIQ fills the gap when a student's cart is below the ₹199 free-delivery threshold. Instead of random impulse snacks, it suggests items the student is about to run out of (depletion cart-filler), private-label staples, and routine picks. A second-price ad auction with category locking sits behind the Sponsored slot. A "Roommate Restock Sync" mode pools shared hostel staples into larger baskets. It does not reduce spend and adds no new discounts. Everything runs locally on mock data, and every economic figure is illustrative.

## Setup

```bash
npm install
cp .env.example .env        # optional: defaults are fine for the mock demo
npm run dev                 # starts the API (port 8787) and the UI (port 5173)
```

Open http://localhost:5173. The UI loads Inter and JetBrains Mono from Google Fonts. Without internet access, it falls back to system fonts.

Other scripts:
- `npm test`: runs the three unit test files (Vitest).
- `npm run build`: type-checks the server and client, then builds the UI.
- `npm run lint`: TypeScript checks for both sides.

## Swiggy MCP status: not live in this submission

- **Live calls are off.** `USE_LIVE_SWIGGY_MCP` is `false`. All data comes from simulated files shaped like Swiggy Instamart responses. The status pill reads "Simulated MCP (Schema-Matched)".
- **Built:** a Streamable HTTP client (`initialize`, then `tools/call`) with a 3-second budget. Any error or timeout falls back to mock data and shows `FALLBACK`.
- **Verified:** the Instamart endpoint `https://mcp.swiggy.com/im` and several tool names, from the Builders Club docs. Food, Dineout and Scenes endpoints are not verified.
- **Not done yet:** (1) a Builders Club OAuth access token, (2) mapping each RestockIQ call to a real tool's arguments and response fields, and (3) a test against the live endpoint.
- **Do not enable the flag for the demo.** Until step (2) is done, every call would go to a tool named `TBD` and fall back.

## Simulated tool name → Swiggy Builders Club tool name map

The internal names live in `server/config/mcpToolMap.json`. Each entry has a `candidate_name` (the closest real Builders Club tool) and a `match` value. `real_name` stays `TBD` until the arguments are verified, because the client calls whatever is in `real_name` when live mode is on.

| Internal name (trace) | Server | Candidate Builders Club tool | Match |
|---|---|---|---|
| `get_nearby_dark_store_inventory` | Instamart | `search_products` | Partial |
| `get_product_details` | Instamart | `search_products` | Partial |
| `get_purchase_history` | Instamart | `your_go_to_items` | Partial (fit not verified) |
| `search_recent_signals` | Food | none found | Food server unverified |
| `get_hostel_and_groupmate_priors` | Instamart | none | Local RestockIQ aggregate |
| `filter_items_by_depletion_gap` | Instamart | none | Computed locally |
| `run_ad_auction` | Scenes | none | Computed locally; Scenes unverified |
| `compute_pnl` | Instamart | none | Computed locally |

Builders Club reference page titles seen during research include `get_cart`, `update_cart`, `checkout`, `your_go_to_items`, `search_menu`, `list_coupons`, and `get_food_cart`. None has been matched to a RestockIQ call yet.

## P&L formula and where it lives

```
Net Contribution = Σ(item_price × gross_margin_pct)
                 + platform_fee (14.99)
                 + delivery_fee_collected
                 + ad_revenue
                 − fulfilment_cost
fulfilment_cost = 42 + 3 × max(0, item_count − 1)
```

- Calculation: `server/services/pnlCalculator.ts`
- Constants: `server/data/assumptions.json`
- Tooltip: `client/src/components/PnlCard.tsx`

**Tuning (brief 6.5).** The default cart has to fall below ₹30, and the RestockIQ state (₹249) has to reach it. `gross_margin_pct` was tuned as follows:
- Maggi (0.06) and Cadbury (0.05) are low-margin, so the default cart nets ₹22.34.
- Vaseline 42g (0.40) and Almonds (0.45) carry healthier margins. With the ₹12.50 ad revenue, the ₹249 cart nets ₹32.39.
- Almonds at 0.45 is the highest margin in the catalog, so it is also the `margin_score` reference.

Unit tests in `tests/pnlCalculator.test.ts` pin both figures.

## Assumptions

All economic constants are in `server/data/assumptions.json` and appear in the in-app "Assumptions & Sources" panel, marked "Illustrative — verify before pitching." Every item has `verified: false`.

- Free-delivery threshold ₹199, delivery fee ₹45, platform fee ₹14.99, fulfilment ₹42 base plus ₹3 per extra item, contribution target ₹30, auction floor ₹5, depletion threshold 0.85, snooze window 14 days.
- Private-label retention 2.5x, ad margin 0.92, and figures taken from the strategy PDF (Instamart adjusted EBITDA margin −12.3%, 74.2% overbuying, 40% post-purchase regret). These come from the PDF, which cites external sources. Not independently verified.

Judgment calls, stated so they can be reviewed:
1. **Slot 1 priority.** Depletion wins by default, so the mockup holds (Vaseline WINNER, Kajal AFFINITY MATCH). A freshly fired affinity signal outranks depletion, which is what the "Trigger Beauty Affinity Signal" button demonstrates.
2. **Second-price clearing.** The winner pays the second-highest bid in its pool, floored at ₹5. A sole bidder pays its `reserve_cpc` (₹12.50 for Vaseline) so the mockup's CPC is reproduced. Pure second-price with no competitor would otherwise pay the floor.
3. **Prices.** Smart Fill sample prices stay within ₹40–₹120, as brief §5 requires, including the electric kettle (₹110) and umbrella (₹99), which are non-replenishable and never shown. The roommate wishlist items (₹90–₹195) are listed in the brief itself and are not Smart Fill cards.
4. **Stock-out.** The substitute takes Slot 1 with an amber "In-Stock Swap" pill and no sponsored label, because the ad bid is for the 42g SKU only. The trace logs `SUBSTITUTED` (brief §7.4). Brief §4.5 mentions `FALLBACK`; I chose `SUBSTITUTED`.
5. **Cold start.** Tiers 2 and 3 have no depletion candidates, so Slot 1 holds the top organic pick instead of a sponsored card. Tier-2 cards show category counts only. Tier-3 cards show aggregated shares only.
6. **Snooze on a sponsored card.** The next eligible item takes Slot 1, usually Kajal through the affinity pool.
7. **Mockup counts.** The MCP server tool counts (16 / 20 / 11 / 15) come from the mockup and are not verified against Builders Club.

## Demo script (2–3 minutes)

1. **Problem (0:00–0:30).** Show the cart stuck at ₹135, ₹64 short of ₹199, with the ₹45 delivery fee. Point to the Live Per-Order Contribution card at ₹22.34, below the ₹30 target.
2. **P&L flip (0:30–1:15).** Click + Add on Vaseline (₹55, Sponsored), then + Add on Almonds (₹59, Private Label). The subtotal reaches ₹249, delivery drops to ₹0, the bar turns green at ₹32.39, ad revenue shows +₹12.50, and promo burn stays ₹0. Watch the trace fill in.
3. **Cold-start persona (1:15–1:40).** Switch to "New User — Roommate-Linked (Tier 2)". The header changes to the anonymized room-group text, and the trace logs `get_hostel_and_groupmate_priors(tier=2)`. The Cohort tab is empty, since no individual history is shown.
4. **Roommate sync (1:40–2:00).** Back on the Returning Student persona, switch to Roommate Restock Sync and click "+ Add All Room Staples (₹580)". The subtotal reaches ₹715 and free delivery unlocks.
5. **MCP tools and ad auction (2:00–2:30).** On the MCP Tools tab, trigger the Beauty Affinity Signal. Kajal takes Slot 1, and the Ad Campaigns table shows the energy drink rejected for category lock. Then simulate the dark-store stock-out and point to the SUBSTITUTED trace entry.
6. **Assumptions (2:30–3:00).** Open "Assumptions & Sources". Every figure is marked illustrative and unverified.

## Known limitations

- **Mock data.** All catalog, history, and priors are sample data in `server/data/`.
- **Simulated CPC.** Ad revenue uses the simulated clearing price, not a real auction.
- **Single-user session.** There is one in-memory session on the server. Reset Demo clears it.
- **No real payments and no real orders.** Checkout only shows a confirmation modal.
- **Live MCP off.** Tool names are candidates only. Argument mapping and a Builders Club access token are pending (see "Swiggy MCP status").
- **Fonts need internet.** Without it, the UI uses system fonts and the console shows one blocked-resource error.

## Project layout

```
client/   React + Vite + Tailwind UI (components/, state/appState.ts)
server/   Express API, services (depletion, auction, cold start, P&L, MCP adapter, session)
          config/ (constants, mcpToolMap.json), data/ (catalog, history, personas, priors, bids, assumptions)
tests/    depletionEngine, adAuction, pnlCalculator
```# RestockIQ
