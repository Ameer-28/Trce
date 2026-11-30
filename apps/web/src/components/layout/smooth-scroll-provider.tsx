'use client';

import * as React from 'react';

interface SmoothScrollProviderProps {
  children: React.ReactNode;
}

/**
 * Provider scroll ringan berbasis native browser (tanpa loop requestAnimationFrame permanen).
 * Menangani kunci scroll modal (trce:scroll-lock) dan anchor smooth scroll dengan hormat pada prefers-reduced-motion.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleScrollLock = (event: Event) => {
      const customEvent = event as CustomEvent<{ locked?: boolean }>;
      document.documentElement.style.overflow = customEvent.detail?.locked ? 'hidden' : '';
    };
    window.addEventListener('trce:scroll-lock', handleScrollLock);

    const handleLinkClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const clickable = target.closest<HTMLAnchorElement | HTMLButtonElement>(
        'a, button[data-scroll-to]',
      );
      if (!clickable) return;

      const href = clickable.getAttribute('href') || clickable.getAttribute('data-scroll-to');
      if (!href) return;

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';

      let targetId: string | null = null;
      if (href.startsWith('#')) {
        targetId = href.slice(1);
      } else if (
        (href.startsWith('/#') || href.startsWith(`${window.location.origin}/#`)) &&
        window.location.pathname === '/'
      ) {
        const hashIdx = href.indexOf('#');
        targetId = href.slice(hashIdx + 1);
      }

      if (targetId !== null) {
        event.preventDefault();
        if (targetId === '' || targetId === 'top') {
          window.scrollTo({ top: 0, behavior });
          window.history.pushState(null, '', window.location.pathname);
          return;
        }

        const targetElement = document.getElementById(targetId);
        if (targetElement) {
          const top = targetElement.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: Math.max(0, top), behavior });
          window.history.pushState(null, '', `#${targetId}`);
        }
        return;
      }

      if (
        window.location.pathname === '/' &&
        (href === '/' || href === window.location.origin || href === `${window.location.origin}/`)
      ) {
        if (window.scrollY > 10) {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior });
        }
      }
    };

    document.addEventListener('click', handleLinkClick, { capture: true });

    return () => {
      document.documentElement.style.overflow = '';
      window.removeEventListener('trce:scroll-lock', handleScrollLock);
      document.removeEventListener('click', handleLinkClick, { capture: true });
    };
  }, []);

  return <>{children}</>;
}
