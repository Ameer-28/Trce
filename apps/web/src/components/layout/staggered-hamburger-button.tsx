'use client';

import * as React from 'react';

export interface StaggeredHamburgerButtonProps {
  isOpen: boolean;
  onClick: () => void;
  isDark?: boolean;
  ariaLabel?: string;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
  className?: string;
}

/**
 * Tombol pemicu hamburger bergaya React Bits StaggeredMenu:
 * label teks bergulir vertikal ("Menu" <-> "Tutup") dan ikon silang dua garis (+)
 * yang berotasi halus menjadi (x) saat panel terbuka.
 */
export function StaggeredHamburgerButton({
  isOpen,
  onClick,
  isDark = false,
  ariaLabel = 'Toggle menu',
  buttonRef,
  className = '',
}: StaggeredHamburgerButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-expanded={isOpen}
      data-testid="staggered-menu-toggle"
      className={`inline-flex items-center gap-2 rounded-xl px-2.5 min-h-[44px] font-extrabold text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer focus:outline-hidden focus-visible:ring-2 ${
        isDark
          ? 'text-white hover:text-[#FF7A4D] focus-visible:ring-[#FF7A4D]'
          : 'text-[#061716] hover:text-[#3D5451] focus-visible:ring-[#0F766E]'
      } ${className}`}
    >
      <span className="h-4 overflow-hidden inline-flex items-start" aria-hidden="true">
        <span
          className={`flex flex-col leading-4 transition-transform duration-300 ease-out motion-reduce:transition-none ${
            isOpen ? '-translate-y-4' : 'translate-y-0'
          }`}
        >
          <span className="h-4 flex items-center">Menu</span>
          <span className="h-4 flex items-center">Tutup</span>
        </span>
      </span>

      <span
        className="relative w-3.5 h-3.5 flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <span
          className={`absolute w-3.5 h-[2px] bg-current rounded-full transition-transform duration-300 ease-out motion-reduce:transition-none ${
            isOpen ? 'rotate-45' : 'rotate-0'
          }`}
        />
        <span
          className={`absolute w-3.5 h-[2px] bg-current rounded-full transition-transform duration-300 ease-out motion-reduce:transition-none ${
            isOpen ? '-rotate-45' : 'rotate-90'
          }`}
        />
      </span>
    </button>
  );
}
