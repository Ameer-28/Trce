'use client';

import * as React from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export interface ScrollWordRevealProps {
  /** Teks lengkap yang akan dianimasikan per kata saat discroll */
  text: string;
  /** Tag heading semantik: h1 | h2 | h3 */
  as?: 'h1' | 'h2' | 'h3';
  /** Kelas styling kontainer */
  className?: string;
  /** Frasa yang diberi penekanan warna aksen (misal: 'platform sirkular') */
  highlightPhrase?: string;
  /** Kelas styling penekanan warna aksen */
  highlightClassName?: string;
}

/**
 * Komponen animasi judul berbasis GSAP + ScrollTrigger.
 * Memunculkan teks kata-demi-kata (word reveal) saat elemen memasuki viewport scroll.
 * Otomatis terdegradasi ke teks statis jika prefers-reduced-motion aktif atau saat SSR.
 */
export function ScrollWordReveal({
  text,
  as: Component = 'h2',
  className = '',
  highlightPhrase,
  highlightClassName = 'text-lime-400',
}: ScrollWordRevealProps) {
  const containerRef = React.useRef<HTMLHeadingElement>(null);

  const words = React.useMemo(() => {
    return text.trim().split(/\s+/);
  }, [text]);

  const highlightWordsSet = React.useMemo(() => {
    if (!highlightPhrase) return new Set<string>();
    return new Set(
      highlightPhrase
        .toLowerCase()
        .split(/\s+/)
        .map((w) => w.replace(/[^\w]/g, '')),
    );
  }, [highlightPhrase]);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    const wordEls = el.querySelectorAll<HTMLSpanElement>('.reveal-word');
    if (wordEls.length === 0) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      gsap.set(wordEls, { opacity: 1, y: 0, filter: 'none' });
      return;
    }

    const ctx = gsap.context(() => {
      const rect = el.getBoundingClientRect();
      const isInInitialViewport = rect.top < window.innerHeight * 0.9;

      if (isInInitialViewport) {
        gsap.fromTo(
          wordEls,
          { opacity: 1, y: 8 },
          { opacity: 1, y: 0, filter: 'none', stagger: 0.035, duration: 0.4, ease: 'power2.out' },
        );
        return;
      }

      gsap.fromTo(
        wordEls,
        {
          opacity: 0,
          y: 12,
          filter: 'blur(2px)',
        },
        {
          opacity: 1,
          y: 0,
          filter: 'none',
          stagger: 0.045,
          duration: 0.55,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            end: 'bottom 60%',
            toggleActions: 'play none none reverse',
          },
        },
      );
    }, el);

    return () => ctx.revert();
  }, [words]);

  return (
    <Component ref={containerRef} className={className}>
      {words.map((word, idx) => {
        const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
        const isHighlight = highlightWordsSet.has(cleanWord);
        return (
          <React.Fragment key={`${word}-${idx}`}>
            <span
              className={`reveal-word inline-block mr-[0.28em] will-change-transform ${
                isHighlight ? highlightClassName : ''
              }`}
            >
              {word}
            </span>{' '}
          </React.Fragment>
        );
      })}
    </Component>
  );
}
