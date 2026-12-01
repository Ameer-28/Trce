'use client';

import * as React from 'react';

interface UseStaggeredMenuOptions {
  isOpen: boolean;
  onClose: () => void;
}

const EXIT_ANIMATION_MS = 280;

/**
 * Mengatur siklus render, tombol Escape, serta fase masuk/keluar CSS composited
 * untuk panel navigasi seluler tanpa memuat runtime GSAP pada header publik.
 */
export function useStaggeredMenu({ isOpen, onClose }: UseStaggeredMenuOptions) {
  const [shouldRender, setShouldRender] = React.useState(isOpen);
  const [isVisible, setIsVisible] = React.useState(isOpen);

  React.useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        setIsVisible(true);
        return;
      }
      const rafId = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(rafId);
    }

    setIsVisible(false);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setShouldRender(false);
      return;
    }

    const timer = window.setTimeout(() => setShouldRender(false), EXIT_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return { shouldRender, isVisible };
}
