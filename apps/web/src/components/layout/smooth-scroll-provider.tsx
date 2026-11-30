'use client';

import * as React from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

interface SmoothScrollProviderProps {
  children: React.ReactNode;
}

/**
 * Provider untuk smooth scroll menggunakan Lenis yang terintegrasi dengan GSAP ScrollTrigger.
 * Menghormati preferensi prefers-reduced-motion untuk standar aksesibilitas WCAG.
 * Klik tautan navigasi dan anchor meluncur halus (smooth scroll) menuju elemen tujuan.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    // Aksesibilitas WCAG: jangan aktifkan smooth scroll jika pengguna meminta reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    // Inisialisasi Lenis dengan autoRaf dan smooth scrolling aktif
    const lenis = new Lenis({
      autoRaf: true,
      respectReducedMotion: true,
      smoothWheel: true,
      syncTouch: false,
      anchors: true,
      allowNestedScroll: true,
      prevent: (node) => Boolean(node.closest('[data-lenis-prevent], [role="dialog"]')),
    });

    const handleScrollLock = (event: Event) => {
      const customEvent = event as CustomEvent<{ locked?: boolean }>;
      if (customEvent.detail?.locked) {
        lenis.stop();
      } else {
        lenis.start();
      }
    };
    window.addEventListener('trce:scroll-lock', handleScrollLock);

    // Sinkronisasi update posisi scroll ke ScrollTrigger saat scroll terjadi
    const handleScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on('scroll', handleScroll);

    // Tangani klik tautan menu navbar & anchor agar meluncur secara halus (smooth scroll)
    const handleLinkClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const clickable = target.closest<HTMLAnchorElement | HTMLButtonElement>(
        'a, button[data-scroll-to]',
      );
      if (!clickable) return;

      const href = clickable.getAttribute('href') || clickable.getAttribute('data-scroll-to');
      if (!href) return;

      // Cek apakah tautan mengarah ke anchor pada halaman yang sama
      let targetId: string | null = null;
      if (href.startsWith('#')) {
        targetId = href.slice(1);
      } else if (
        (href.startsWith('/#') || href.startsWith(window.location.origin + '/#')) &&
        window.location.pathname === '/'
      ) {
        const hashIdx = href.indexOf('#');
        targetId = href.slice(hashIdx + 1);
      }

      if (targetId !== null) {
        event.preventDefault();
        if (targetId === '' || targetId === 'top') {
          lenis.scrollTo(0, {
            offset: 0,
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          });
          window.history.pushState(null, '', window.location.pathname);
          return;
        }

        const targetElement = document.getElementById(targetId);
        if (targetElement) {
          lenis.scrollTo(targetElement, {
            offset: -80, // Ruang agar bagian atas target tidak tertutup sticky navbar
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          });
          window.history.pushState(null, '', '#' + targetId);
        }
        return;
      }

      // Klik logo atau tombol beranda saat sudah di beranda: scroll halus ke atas
      if (
        window.location.pathname === '/' &&
        (href === '/' || href === window.location.origin || href === window.location.origin + '/')
      ) {
        if (window.scrollY > 10) {
          event.preventDefault();
          lenis.scrollTo(0, {
            offset: 0,
            duration: 1.0,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          });
        }
      }
    };

    document.addEventListener('click', handleLinkClick, { capture: true });

    return () => {
      window.removeEventListener('trce:scroll-lock', handleScrollLock);
      document.removeEventListener('click', handleLinkClick, { capture: true });
      lenis.off('scroll', handleScroll);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
