'use client';

import * as React from 'react';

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
 * Komponen animasi judul berbasis IntersectionObserver + CSS GPU-composited (`transform`, `opacity`).
 * Memunculkan teks kata-demi-kata saat elemen memasuki viewport scroll tanpa membebani main thread
 * atau menggunakan animasi `filter` non-composited. Otomatis statis pada SSR & `prefers-reduced-motion`.
 */
export function ScrollWordReveal({
  text,
  as: Component = 'h2',
  className = '',
  highlightPhrase,
  highlightClassName = 'text-lime-400',
}: ScrollWordRevealProps) {
  const containerRef = React.useRef<HTMLHeadingElement>(null);
  const [isVisible, setIsVisible] = React.useState(true);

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

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      setIsVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    // Keep above-the-fold headings immediately visible so LCP is never delayed.
    if (rect.top < window.innerHeight * 0.9) {
      setIsVisible(true);
      return;
    }

    setIsVisible(false);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [words]);

  return (
    <Component ref={containerRef} className={className}>
      {words.map((word, idx) => {
        const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
        const isHighlight = highlightWordsSet.has(cleanWord);
        return (
          <React.Fragment key={`${word}-${idx}`}>
            <span
              className={`reveal-word inline-block mr-[0.28em] transition-[transform,opacity] duration-500 ease-out ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
              } ${isHighlight ? highlightClassName : ''}`}
              style={isVisible ? { transitionDelay: `${idx * 35}ms` } : undefined}
            >
              {word}
            </span>{' '}
          </React.Fragment>
        );
      })}
    </Component>
  );
}
