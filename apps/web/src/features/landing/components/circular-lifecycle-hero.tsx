'use client';

import * as React from 'react';
import Image from 'next/image';
import { LIFECYCLE_STAGES } from './circular-lifecycle-data';
import { StepMicroOverlay } from './circular-lifecycle-overlays';

const CYCLE_INTERVAL_MS = 2800;

/**
 * Ilustrasi murni alur sirkularitas pakaian dengan transisi CSS GPU-composited berkelanjutan (searah jarum jam)
 * tanpa bingkai kotak, tombol jeda, maupun kotak penjelasan tambahan.
 */
export function CircularLifecycleHero() {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isHovered, setIsHovered] = React.useState(false);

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
            className={`pointer-events-none absolute trce-flow-enter transition-[transform,opacity] duration-500 ease-out will-change-transform ${
              isArrowActive ? `${stage.arrowNudgeClass} opacity-100` : 'opacity-80 scale-100'
            }`}
            style={{
              left: stage.arrowCoord.left,
              top: stage.arrowCoord.top,
              width: stage.arrowCoord.width,
              animationDelay: `${idx * 70}ms`,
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
            className={`absolute group cursor-pointer rounded-2xl trce-flow-enter transition-[transform,opacity] duration-500 ease-out will-change-transform focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
              isActive
                ? 'z-20 -translate-y-1.5 scale-[1.045] opacity-100'
                : 'z-10 translate-y-0 scale-100 opacity-90 hover:scale-[1.02] hover:opacity-100'
            }`}
            style={{
              left: stage.coord.left,
              top: stage.coord.top,
              width: stage.coord.width,
              animationDelay: `${(idx + 4) * 70}ms`,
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
