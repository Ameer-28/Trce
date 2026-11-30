'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import type { SelectMenuPosition, SelectOptionItem } from '@/lib/select-options';
import { cn } from '@/lib/utils';

interface SelectMenuProps {
  listboxId: string;
  ariaLabel?: string;
  menuPos: SelectMenuPosition;
  options: SelectOptionItem[];
  currentValue: string;
  highlightedIdx: number;
  listRef: React.RefObject<HTMLDivElement | null>;
  onHighlight: (idx: number) => void;
  onSelect: (value: string) => void;
}

export function SelectMenu({
  listboxId,
  ariaLabel,
  menuPos,
  options,
  currentValue,
  highlightedIdx,
  listRef,
  onHighlight,
  onSelect,
}: SelectMenuProps) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={listRef}
      id={listboxId}
      role="listbox"
      aria-label={ariaLabel}
      style={{
        position: 'fixed',
        top: menuPos.top,
        left: menuPos.left,
        width: menuPos.width,
        transform: menuPos.openUpward ? 'translateY(-100%)' : undefined,
      }}
      className="z-[1200] max-h-64 overflow-y-auto rounded-2xl border border-[#0F766E]/25 bg-[#F8F7F9]/95 p-1.5 backdrop-blur-xl shadow-[0_20px_48px_-12px_rgba(6,23,22,0.28)] animate-in fade-in zoom-in-95 duration-150"
    >
      {options.map((opt, idx) => {
        const isSelected = opt.value === currentValue;
        return (
          <div
            key={`${opt.value}-${idx}`}
            id={`${listboxId}-opt-${idx}`}
            role="option"
            data-value={opt.value}
            aria-selected={isSelected}
            aria-disabled={opt.disabled || undefined}
            onMouseEnter={() => onHighlight(idx)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => !opt.disabled && onSelect(opt.value)}
            className={cn(
              'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer select-none',
              isSelected
                ? 'bg-[#0F766E] font-semibold text-white shadow-xs'
                : idx === highlightedIdx
                  ? 'bg-[#E3F3F0] text-[#061716]'
                  : 'text-[#061716] hover:bg-[#E3F3F0]/70',
              opt.disabled && 'cursor-not-allowed opacity-45',
            )}
          >
            <span className="truncate">{opt.label}</span>
            {isSelected && <Check className="h-4 w-4 shrink-0 text-[#E3F3F0]" aria-hidden="true" />}
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
