// Phone-sized frame (360×740, shrinks on short screens) holding the Hostel Block C shopping screen.
import { useState, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  footer: ReactNode;
}

export default function MobilePreview({ children, footer }: Props) {
  const [bannerOpen, setBannerOpen] = useState(true);
  return (
    <div className="flex h-full w-full items-center justify-center p-4">
      <div className="flex h-[min(740px,calc(100vh-88px))] w-[360px] max-w-full flex-col overflow-hidden rounded-[2.2rem] border-[10px] border-ink bg-white shadow-sm">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" />
            </svg>
            Hostel Block C
          </div>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-label="Cart">
            <circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.5 12h11L21 7H6" />
          </svg>
        </div>
        <button
          type="button"
          onClick={() => setBannerOpen((o) => !o)}
          className="flex shrink-0 items-center justify-between bg-canvas px-4 py-1.5 text-left text-xs text-muted"
        >
          {bannerOpen
            ? 'Ordering late-night food on Swiggy? Bundle your due Instamart essentials in 1 tap.'
            : 'Cross-sell banner (tap to expand)'}
          <span aria-hidden="true">{bannerOpen ? '▴' : '▾'}</span>
        </button>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">{children}</div>
        <div className="shrink-0 border-t border-border bg-white px-4 py-3">{footer}</div>
      </div>
    </div>
  );
}
