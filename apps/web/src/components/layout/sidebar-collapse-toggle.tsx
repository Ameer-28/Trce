'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface SidebarCollapseToggleProps {
  isCollapsed: boolean;
  onToggle: () => void;
  controlsId: string;
  variant?: 'dark' | 'light';
}

/**
 * Floating border toggle button to minimize or expand the desktop navigation sidebar.
 */
export function SidebarCollapseToggle({
  isCollapsed,
  onToggle,
  controlsId,
  variant = 'dark',
}: SidebarCollapseToggleProps) {
  const label = isCollapsed ? 'Perluas sidebar' : 'Kecilkan sidebar';
  const themeClass =
    variant === 'dark'
      ? 'bg-[#061716] text-[#E3F3F0] border-[#0F766E]/60 hover:bg-[#0F766E] hover:text-white focus-visible:ring-[#FF7A4D]'
      : 'bg-white text-[#061716] border-[#0F766E]/35 hover:bg-[#0F766E] hover:text-white focus-visible:ring-[#0F766E]';

  return (
    <button
      type="button"
      data-testid="sidebar-collapse-toggle"
      onClick={onToggle}
      aria-expanded={!isCollapsed}
      aria-controls={controlsId}
      aria-label={label}
      title={label}
      className={`hidden md:inline-flex items-center justify-center absolute -right-3.5 top-6 z-40 h-7 w-7 rounded-full border shadow-xs transition-colors duration-150 cursor-pointer focus:outline-hidden focus-visible:ring-2 ${themeClass}`}
    >
      {isCollapsed ? (
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      ) : (
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}

export function SidebarTooltip({
  label,
  variant = 'dark',
}: {
  label: string;
  variant?: 'dark' | 'light';
}) {
  const borderClass =
    variant === 'dark'
      ? 'border-white/20 uppercase tracking-wider text-[11px] font-bold'
      : 'border-[#0F766E]/30 text-xs font-semibold';
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 whitespace-nowrap rounded-lg bg-[#061716] border px-2.5 py-1.5 text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 z-50 ${borderClass}`}
    >
      {label}
    </span>
  );
}
