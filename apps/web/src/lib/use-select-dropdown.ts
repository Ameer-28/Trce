'use client';

import * as React from 'react';
import {
  computeSelectMenuPosition,
  getNextSelectHighlightIndex,
  type SelectMenuPosition,
  type SelectOptionItem,
} from '@/lib/select-options';

interface UseSelectDropdownArgs {
  options: SelectOptionItem[];
  currentValue: string;
  disabled?: boolean;
}

export function useSelectDropdown({ options, currentValue, disabled }: UseSelectDropdownArgs) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [highlightedIdx, setHighlightedIdx] = React.useState(0);
  const [menuPos, setMenuPos] = React.useState<SelectMenuPosition | null>(null);

  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const listRef = React.useRef<HTMLDivElement | null>(null);

  const syncMenuPosition = React.useCallback(() => {
    if (triggerRef.current) {
      setMenuPos(computeSelectMenuPosition(triggerRef.current.getBoundingClientRect()));
    }
  }, []);

  React.useEffect(() => {
    if (!isOpen) return;
    syncMenuPosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !listRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };
    const handleResize = () => {
      syncMenuPosition();
    };
    const handleScroll = (e: Event) => {
      if (e.target instanceof Node && listRef.current?.contains(e.target)) return;
      const triggerEl = triggerRef.current;
      if (!triggerEl) {
        setIsOpen(false);
        return;
      }
      const rect = triggerEl.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        setIsOpen(false);
        return;
      }
      setMenuPos(computeSelectMenuPosition(rect));
    };

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen, syncMenuPosition]);

  const openMenu = () => {
    if (disabled || options.length === 0) return;
    const activeIdx = options.findIndex((opt) => opt.value === currentValue);
    setHighlightedIdx(activeIdx >= 0 ? activeIdx : 0);
    syncMenuPosition();
    setIsOpen(true);
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    onSelectValue: (nextVal: string) => void,
  ) => {
    if (disabled) return;
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault();
      setIsOpen(false);
      return;
    }
    const nextIdx = getNextSelectHighlightIndex(e.key, highlightedIdx, options.length);
    if (nextIdx !== null) {
      e.preventDefault();
      setHighlightedIdx(nextIdx);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const opt = options[highlightedIdx];
      if (opt && !opt.disabled) onSelectValue(opt.value);
    }
  };

  return {
    isOpen,
    setIsOpen,
    highlightedIdx,
    setHighlightedIdx,
    menuPos,
    triggerRef,
    listRef,
    openMenu,
    handleKeyDown,
  };
}
