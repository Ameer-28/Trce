'use client';

import * as React from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { LIFECYCLE_STAGES } from './circular-lifecycle-data';
import { StepMicroOverlay } from './circular-lifecycle-overlays';

const CYCLE_INTERVAL_MS = 2800;

/**
 * Ilustrasi murni alur sirkularitas pakaian dengan animasi GSAP berkelanjutan (searah jarum jam)
 * tanpa bingkai kotak, tombol jeda, maupun kotak penjelasan tambahan.
 */
export function CircularLifecycleHero() {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isHovered, setIsHovered] = React.useState(false);

  // Animasi masuk bertahap (Step 1 -> 2 -> 3 -> 4) memakai GSAP
  React.useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-flow-piece]', {
        opacity: 0,
        scale: 0.92,
        y: 10,
        duration: 0.55,
        stagger: 0.09,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  // Putaran otomatis searah jarum jam (1 -> 2 -> 3 -> 4 -> 1) yang dijeda hanya saat pointer berada di atasnya
  React.useEffect(() => {
    if (isHovered) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % LIFECYCLE_STAGES.length);
    }, CYCLE_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [activeIndex, isHovered]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Diagram alur hidup pakaian sirkular Trce"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative w-full aspect-[795/568] select-none"
    >
      {/* 4 Panah Penghubung Searah Jarum Jam */}
      {LIFECYCLE_STAGES.map((stage, idx) => {
        const isArrowActive = activeIndex === idx;
        return (
          <div
            key={`arrow-${stage.step}`}
            data-flow-piece="arrow"
            aria-hidden="true"
            className={`pointer-events-none absolute transition-all duration-500 ease-out ${
              isArrowActive
                ? `${stage.arrowNudgeClass} drop-shadow-[0_6px_12px_rgba(15,118,110,0.28)] opacity-100`
                : 'opacity-85 scale-100'
            }`}
            style={{
              left: stage.arrowCoord.left,
              top: stage.arrowCoord.top,
              width: stage.arrowCoord.width,
            }}
          >
            <Image
              src={stage.arrowSrc}
              alt=""
              width={stage.arrowCoord.imgWidth}
              height={stage.arrowCoord.imgHeight}
              sizes="(max-width: 768px) 22vw, 120px"
              priority
              className="w-full h-auto block select-none"
            />
          </div>
        );
      })}

      {/* 4 Tahapan Ilustrasi Asli + Efek Mikro */}
      {LIFECYCLE_STAGES.map((stage, idx) => {
        const isActive = activeIndex === idx;
        return (
          <button
            key={`step-${stage.step}`}
            type="button"
            data-flow-piece="step"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Pilih ${stage.title}`}
            aria-pressed={isActive}
            className={`absolute group cursor-pointer rounded-2xl transition-all duration-500 ease-out focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
              isActive
                ? 'z-20 -translate-y-1.5 scale-[1.045] drop-shadow-[0_14px_26px_rgba(6,23,22,0.18)]'
                : 'z-10 translate-y-0 scale-100 opacity-95 hover:scale-[1.02] hover:opacity-100'
            }`}
            style={{
              left: stage.coord.left,
              top: stage.coord.top,
              width: stage.coord.width,
            }}
          >
            <Image
              src={stage.spriteSrc}
              alt={stage.alt}
              width={stage.coord.imgWidth}
              height={stage.coord.imgHeight}
              sizes="(max-width: 768px) 44vw, 280px"
              priority
              className="w-full h-auto block select-none"
            />
            <StepMicroOverlay stepNumber={stage.step} isActive={isActive} />
          </button>
        );
      })}
    </div>
  );
}
