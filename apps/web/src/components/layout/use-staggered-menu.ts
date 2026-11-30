'use client';

import * as React from 'react';
import gsap from 'gsap';

interface UseStaggeredMenuOptions {
  isOpen: boolean;
  onClose: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Mengatur siklus render, tombol Escape, serta timeline GSAP StaggeredMenu
 * (tirai berlapis `.sm-prelayer`, panel `.sm-panel`, teks `.sm-item-inner`, footer `.sm-footer`).
 */
export function useStaggeredMenu({ isOpen, onClose, containerRef }: UseStaggeredMenuOptions) {
  const [shouldRender, setShouldRender] = React.useState(isOpen);

  React.useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
    }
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

  React.useLayoutEffect(() => {
    const root = containerRef.current;
    if (!shouldRender || !root) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      const prelayers = root.querySelectorAll('.sm-prelayer');
      const panel = root.querySelector('.sm-panel');
      const items = root.querySelectorAll('.sm-item-inner');
      const footer = root.querySelector('.sm-footer');

      if (prefersReduced) {
        if (isOpen) {
          gsap.set([prelayers, panel], { xPercent: 0 });
          gsap.set([items, footer], { yPercent: 0, rotate: 0, opacity: 1 });
        } else {
          setShouldRender(false);
        }
        return;
      }

      if (isOpen) {
        const tl = gsap.timeline();
        if (prelayers.length > 0) {
          tl.fromTo(
            prelayers,
            { xPercent: 100 },
            { xPercent: 0, duration: 0.26, stagger: 0.05, ease: 'power4.out' },
          );
        }
        if (panel) {
          tl.fromTo(
            panel,
            { xPercent: 100 },
            { xPercent: 0, duration: 0.3, ease: 'power4.out' },
            prelayers.length > 0 ? '-=0.18' : 0,
          );
        }
        if (items.length > 0) {
          tl.fromTo(
            items,
            { yPercent: 90, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.28, stagger: 0.04, ease: 'power3.out' },
            '-=0.18',
          );
        }
        if (footer) {
          tl.fromTo(
            footer,
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' },
            '-=0.22',
          );
        }
      } else {
        const tl = gsap.timeline({
          onComplete: () => setShouldRender(false),
        });
        if (items.length > 0) {
          tl.to(items, { opacity: 0, yPercent: 30, duration: 0.12, ease: 'power2.in' });
        }
        if (panel) {
          tl.to(panel, { xPercent: 100, duration: 0.22, ease: 'power3.in' }, '-=0.05');
        }
        if (prelayers.length > 0) {
          tl.to(
            prelayers,
            { xPercent: 100, duration: 0.2, stagger: -0.04, ease: 'power3.in' },
            '-=0.15',
          );
        }
      }
    }, root);

    return () => ctx.revert();
  }, [isOpen, shouldRender, containerRef]);

  return { shouldRender };
}
