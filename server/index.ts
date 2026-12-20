// Express app: REST routes for the RestockIQ demo. Serves JSON only; the Vite dev server serves the UI.
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import { getOrCreateSession, resetSession, addToCart, addRoomStaples, changeQty, snoozeSku, simulateOutOfStock, simulateAffinity, setMode, currentView } from './services/session.js';

dotenv.config();

const app = express();
app.use(express.json());

// Wraps a route so errors come back as JSON 400s instead of crashing the server.
function route(handler: (req: Request, res: Response) => unknown) {
  return async (req: Request, res: Response) => {
    try {
      res.json(await handler(req, res));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  };
}

// Returns the full view for a persona. Switching persona starts a fresh session with its load trace.
app.get('/api/state', route(async (req) => {
  const persona = typeof req.query.persona === 'string' ? req.query.persona : undefined;
  await getOrCreateSession(persona);
  return currentView();
}));

// Cart changes: add one unit from Smart Fill or the wishlist, or step quantity up/down.
app.post('/api/cart', route((req) => {
  const { action, sku_id } = req.body as { action: 'add' | 'inc' | 'dec'; sku_id: string };
  if (action === 'add') return addToCart(sku_id);
  if (action === 'inc') return changeQty(sku_id, 1);
  if (action === 'dec') return changeQty(sku_id, -1);
  throw new Error(`Unknown cart action: ${action}`);
}));

// Roommate Restock Sync: add every room staple not yet in the cart.
app.post('/api/cart/room-staples', route((req) => {
  const { sku_ids } = req.body as { sku_ids: string[] };
  return addRoomStaples(sku_ids);
}));

// Snooze 14d or Already Have It on a Smart Fill card.
app.post('/api/snooze', route((req) => {
  const { sku_id, reason } = req.body as { sku_id: string; reason: 'snooze' | 'already_have' };
  return snoozeSku(sku_id, reason);
}));

app.post('/api/simulate/oos', route(() => simulateOutOfStock()));
app.post('/api/simulate/affinity', route(() => simulateAffinity()));
app.post('/api/mode', route((req) => setMode((req.body as { mode: 'solo' | 'roommate' }).mode)));
app.post('/api/reset', route(() => resetSession() && currentView()));

const port = Number(process.env.PORT ?? 8787);
app.listen(port, () => {
  console.log(`RestockIQ API on http://localhost:${port}`);
});
