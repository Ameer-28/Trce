'use client';

import * as React from 'react';
import Link from 'next/link';
import { Compass, Plus, RefreshCw, Shirt, UserCog } from 'lucide-react';

export interface ConsumerBottomNavProps {
  currentPath: string;
}

const BAR_HEIGHT = 64;
const DEFAULT_BAR_WIDTH = 366;

/**
 * Generates an SVG path for a rounded floating dock with a centered U-shaped cradle
 * underneath the raised circular action button.
 */
export function buildNotchedBarPath(width: number, height = BAR_HEIGHT): string {
  const w = Math.max(260, Math.round(width));
  const r = 22;
  const cx = w / 2;
  return `M ${r} 0 L ${cx - 46} 0 C ${cx - 30} 0, ${cx - 33} 36, ${cx} 36 C ${cx + 33} 36, ${cx + 30} 0, ${cx + 46} 0 L ${w - r} 0 Q ${w} 0 ${w} ${r} L ${w} ${height - r} Q ${w} ${height} ${w - r} ${height} L ${r} ${height} Q 0 ${height} 0 ${height - r} L 0 ${r} Q 0 0 ${r} 0 Z`;
}

function isWardrobePath(path: string): boolean {
  return (
    path === '/wardrobe' ||
    path.startsWith('/wardrobe/g/') ||
    path.endsWith('/end-of-life') ||
    path.startsWith('/wardrobe/listings') ||
    path.startsWith('/wardrobe/drop-points') ||
    path.startsWith('/drop-points')
  );
}

interface SideNavSlotProps {
  href: string;
  label: string;
  isActive: boolean;
  icon: React.ReactNode;
}

function SideNavSlot({ href, label, isActive, icon }: SideNavSlotProps) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      aria-current={isActive ? 'page' : undefined}
      className={`relative flex flex-col items-center justify-center h-full min-w-[44px] min-h-[44px] rounded-2xl transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
        isActive ? 'text-[#0F766E]' : 'text-[#526A66] hover:text-[#0F766E]'
      }`}
    >
      {icon}
      <span
        aria-hidden="true"
        className={`mt-1 w-1.5 h-1.5 rounded-full transition-opacity ${
          isActive ? 'bg-[#0F766E] opacity-100' : 'opacity-0'
        }`}
      />
    </Link>
  );
}

/**
 * Notched floating Liquid Glass bottom navbar for mobile Consumer viewports.
 * Order (L -> R): Lemari, Permintaan, + (Buat Kartu Pakaian), Jelajah, Profil & Keamanan.
 */
export function ConsumerBottomNav({ currentPath }: ConsumerBottomNavProps) {
  const dockRef = React.useRef<HTMLDivElement>(null);
  const [barWidth, setBarWidth] = React.useState(DEFAULT_BAR_WIDTH);

  React.useLayoutEffect(() => {
    const el = dockRef.current;
    if (!el) return;

    const updateWidth = () => {
      const nextWidth = Math.round(el.getBoundingClientRect().width);
      if (nextWidth > 0) setBarWidth(nextWidth);
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const notchedPath = React.useMemo(() => buildNotchedBarPath(barWidth), [barWidth]);
  const isNewActive = currentPath.startsWith('/wardrobe/new');

  return (
    <nav
      aria-label="Navigasi bawah konsumen"
      className="md:hidden fixed bottom-3 inset-x-3 z-40 pointer-events-none flex justify-center pb-[env(safe-area-inset-bottom)]"
    >
      <div
        ref={dockRef}
        className="pointer-events-auto relative w-full max-w-[420px] h-16 drop-shadow-[0_12px_26px_rgba(6,23,22,0.14)]"
      >
        {/* Frosted glass background clipped to notched pill path */}
        <div
          aria-hidden="true"
          style={{ clipPath: `path('${notchedPath}')` }}
          className="absolute inset-0 bg-white/88 backdrop-blur-xl backdrop-saturate-150"
        />

        {/* Hairline glass rim stroke along notched contour */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${barWidth} ${BAR_HEIGHT}`}
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <path d={notchedPath} fill="none" stroke="rgba(15, 118, 110, 0.16)" strokeWidth={1.25} />
        </svg>

        <div className="relative z-10 grid grid-cols-5 h-full items-center px-1">
          <SideNavSlot
            href="/wardrobe"
            label="Lemari"
            isActive={isWardrobePath(currentPath)}
            icon={<Shirt className="w-[22px] h-[22px] stroke-[2.1]" aria-hidden="true" />}
          />

          <SideNavSlot
            href="/wardrobe/requests"
            label="Permintaan"
            isActive={currentPath.startsWith('/wardrobe/requests')}
            icon={<RefreshCw className="w-[21px] h-[21px] stroke-[2.1]" aria-hidden="true" />}
          />

          {/* Center floating primary action button */}
          <div className="relative flex flex-col items-center justify-end h-full pb-[7px]">
            <Link
              href="/wardrobe/new"
              aria-label="Buat Kartu Pakaian"
              title="Buat Kartu Pakaian"
              aria-current={isNewActive ? 'page' : undefined}
              className="absolute -top-[21px] left-1/2 -translate-x-1/2 w-[50px] h-[50px] rounded-full bg-[#0F766E] hover:bg-[#0D655E] active:scale-95 text-white flex items-center justify-center shadow-[0_10px_22px_rgba(15,118,110,0.38)] ring-2 ring-white/75 transition-transform focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
            >
              <Plus className="w-6 h-6 stroke-[2.4]" aria-hidden="true" />
            </Link>
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full transition-opacity ${
                isNewActive ? 'bg-[#0F766E] opacity-100' : 'opacity-0'
              }`}
            />
          </div>

          <SideNavSlot
            href="/wardrobe/explore"
            label="Jelajah"
            isActive={
              currentPath.startsWith('/wardrobe/explore') || currentPath.startsWith('/explore')
            }
            icon={<Compass className="w-[22px] h-[22px] stroke-[2.1]" aria-hidden="true" />}
          />

          <SideNavSlot
            href="/wardrobe/profile"
            label="Profil & Keamanan"
            isActive={currentPath.startsWith('/wardrobe/profile')}
            icon={<UserCog className="w-[22px] h-[22px] stroke-[2.1]" aria-hidden="true" />}
          />
        </div>
      </div>
    </nav>
  );
}
