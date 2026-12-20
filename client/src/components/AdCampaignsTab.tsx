// Ad Campaigns tab: the second-price auction table. Every row and status comes from the auction output.
import type { AppView } from '../../../server/types';
import { inr } from '../format';

// Status pill colour by status text.
function pillClass(status: string): string {
  if (status === 'WINNER') return 'bg-successBg text-success';
  if (status.includes('MATCH')) return 'bg-affinityBg text-affinity';
  if (status.startsWith('REJECTED')) return 'bg-red-50 text-red-700';
  return 'bg-canvas text-muted';
}

export default function AdCampaignsTab({ view }: { view: AppView }) {
  return (
    <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
      <div className="mb-1 text-sm font-semibold">Depletion &amp; Search Affinity CPC Auction</div>
      <div className="mb-3 text-xs text-muted">
        Winner pays the second-highest eligible bid (floor ₹5); a sole bidder pays its reserve. Non-winners show their bid. Category lock rejects off-category bids.
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted">
              <th className="py-2 pr-3 font-medium">Auction Name</th>
              <th className="py-2 pr-3 font-medium">Type</th>
              <th className="py-2 pr-3 font-medium">Price (CPC)</th>
              <th className="py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {view.auction.rows.map((row) => (
              <tr key={row.sku_id} className="border-b border-border last:border-0">
                <td className="py-3 pr-3">{row.auction_name}</td>
                <td className="py-3 pr-3">{row.type}</td>
                <td className="num py-3 pr-3">{inr(row.price, 2)}{row.winner ? ' CPC' : ''}</td>
                <td className="py-3">
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${pillClass(row.status)}`}>{row.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
