'use client';

import * as React from 'react';

export interface UseAutoHideHeaderOptions {
  /** Paksa header tetap terlihat saat menu overlay mobile sedang terbuka. */
  isPinnedOpen?: boolean;
  /** Jarak scroll minimum dari atas (px) sebelum header bersembunyi saat scroll turun. */
  hideAfterPx?: number;
  /** Tinggi zona tepi atas viewport (px) untuk memunculkan header lewat hover. */
  topHoverThresholdPx?: number;
}

const SCROLL_DELTA_PX = 4;
const HEADER_BOTTOM_LEAVE_PX = 96;
const HOVER_HIDE_DELAY_MS = 180;

/**
 * Mengelola visibilitas header bergaya editorial e-commerce:
 * tersembunyi saat scroll ke bawah, dan muncul kembali saat scroll ke atas
 * atau saat kursor diarahkan (hover) ke tepi atas viewport.
 */
export function useAutoHideHeader({
  isPinnedOpen = false,
  hideAfterPx = 110,
  topHoverThresholdPx = 28,
}: UseAutoHideHeaderOptions = {}) {
  const [isHiddenOnScroll, setIsHiddenOnScroll] = React.useState(false);
  const [isHoverRevealed, setIsHoverRevealed] = React.useState(false);
  const [isHeaderHovered, setIsHeaderHovered] = React.useState(false);
  const [isFocusWithin, setIsFocusWithin] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);

  const lastScrollYRef = React.useRef(0);
  const isHeaderHoveredRef = React.useRef(false);
  const isHoverRevealedRef = React.useRef(false);
  const hideTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimer = React.useCallback(() => {
    if (hideTimerRef.current !== null) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const setHoverRevealedSafe = React.useCallback((next: boolean) => {
    isHoverRevealedRef.current = next;
    setIsHoverRevealed(next);
  }, []);

  const scheduleHoverHide = React.useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => {
      if (!isHeaderHoveredRef.current) {
        setHoverRevealedSafe(false);
      }
    }, HOVER_HIDE_DELAY_MS);
  }, [clearHideTimer, setHoverRevealedSafe]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    lastScrollYRef.current = Math.max(0, window.scrollY);
    setIsScrolled(window.scrollY > 20);

    const handleScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastScrollYRef.current;

      setIsScrolled(currentY > 20);

      if (currentY <= hideAfterPx) {
        clearHideTimer();
        setIsHiddenOnScroll(false);
        setHoverRevealedSafe(false);
        lastScrollYRef.current = currentY;
        return;
      }

      if (Math.abs(delta) <= SCROLL_DELTA_PX) return;

      if (delta > 0) {
        setIsHiddenOnScroll(true);
        setHoverRevealedSafe(false);
      } else {
        clearHideTimer();
        setIsHiddenOnScroll(false);
      }

      lastScrollYRef.current = currentY;
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (window.scrollY <= hideAfterPx) return;

      if (event.clientY <= topHoverThresholdPx) {
        clearHideTimer();
        setHoverRevealedSafe(true);
      } else if (
        isHoverRevealedRef.current &&
        !isHeaderHoveredRef.current &&
        event.clientY > HEADER_BOTTOM_LEAVE_PX
      ) {
        scheduleHoverHide();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
      clearHideTimer();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [hideAfterPx, topHoverThresholdPx, clearHideTimer, setHoverRevealedSafe, scheduleHoverHide]);

  const handleTopTriggerEnter = React.useCallback(() => {
    clearHideTimer();
    setHoverRevealedSafe(true);
  }, [clearHideTimer, setHoverRevealedSafe]);

  const handleHeaderMouseEnter = React.useCallback(() => {
    clearHideTimer();
    isHeaderHoveredRef.current = true;
    setIsHeaderHovered(true);
  }, [clearHideTimer]);

  const handleHeaderMouseLeave = React.useCallback(() => {
    isHeaderHoveredRef.current = false;
    setIsHeaderHovered(false);
    scheduleHoverHide();
  }, [scheduleHoverHide]);

  const handleHeaderFocusCapture = React.useCallback(() => {
    setIsFocusWithin(true);
  }, []);

  const handleHeaderBlurCapture = React.useCallback((event: React.FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsFocusWithin(false);
    }
  }, []);

  const isHeaderVisible =
    isPinnedOpen || !isHiddenOnScroll || isHoverRevealed || isHeaderHovered || isFocusWithin;

  return {
    isHeaderVisible,
    isScrolled,
    handleTopTriggerEnter,
    handleHeaderMouseEnter,
    handleHeaderMouseLeave,
    handleHeaderFocusCapture,
    handleHeaderBlurCapture,
  };
}
