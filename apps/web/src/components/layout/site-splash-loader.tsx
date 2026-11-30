'use client';

import * as React from 'react';
import Image from 'next/image';

export const SPLASH_STORAGE_KEY = 'trce-splash-seen';

const MIN_SPLASH_VISIBLE_MS = 780;
const EXPAND_COVER_MS = 550;
const REVEAL_FADE_MS = 240;
const REDUCED_MOTION_VISIBLE_MS = 100;
const REDUCED_MOTION_FADE_MS = 80;

type SplashPhase = 'entering' | 'expanding' | 'revealing' | 'done';

// Tracks active document lifecycle across React StrictMode remounts without skipping playback.
let splashClaimedInDocument = false;

function readSplashSeen(): boolean {
  if (typeof window === 'undefined') return false;
  if (document.documentElement.dataset.trceSplashSeen === '1') return true;
  try {
    return window.sessionStorage.getItem(SPLASH_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markSplashSeen(markHtmlAttribute: boolean): void {
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(SPLASH_STORAGE_KEY, '1');
    } catch {
      // Ignore storage failures in restricted browsing modes.
    }
  }
  if (markHtmlAttribute && typeof document !== 'undefined') {
    document.documentElement.dataset.trceSplashSeen = '1';
  }
}

/**
 * Full-viewport initial loading screen displaying only the Trce garment logo.
 * Runs once per browser session entry (never replayed on page refresh) and finishes by zooming
 * the logo outward to fill the screen before smoothly fading into the live site.
 */
export function SiteSplashLoader() {
  const [phase, setPhase] = React.useState<SplashPhase>('entering');
  const imgRef = React.useRef<HTMLImageElement>(null);
  const markLogoDecodedRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    if (
      document.documentElement.dataset.trceSplashSeen === '1' ||
      (readSplashSeen() && !splashClaimedInDocument)
    ) {
      markSplashSeen(true);
      setPhase('done');
      return;
    }

    splashClaimedInDocument = true;
    markSplashSeen(false);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minDelay = reducedMotion ? REDUCED_MOTION_VISIBLE_MS : MIN_SPLASH_VISIBLE_MS;
    const mountedAt = Date.now();

    let waitTimer: ReturnType<typeof setTimeout> | null = null;
    let expandTimer: ReturnType<typeof setTimeout> | null = null;
    let revealTimer: ReturnType<typeof setTimeout> | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let pageReady = document.readyState === 'complete';
    let logoReady = false;
    let logoDecodedAt = 0;

    const cleanup = () => {
      markLogoDecodedRef.current = null;
      window.removeEventListener('load', handlePageLoad);
      if (waitTimer) clearTimeout(waitTimer);
      if (expandTimer) clearTimeout(expandTimer);
      if (revealTimer) clearTimeout(revealTimer);
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };

    const startRevealSequence = () => {
      if (reducedMotion) {
        setPhase('revealing');
        revealTimer = setTimeout(() => {
          markSplashSeen(true);
          setPhase('done');
        }, REDUCED_MOTION_FADE_MS);
        return;
      }

      setPhase('expanding');
      expandTimer = setTimeout(() => {
        setPhase('revealing');
        revealTimer = setTimeout(() => {
          markSplashSeen(true);
          setPhase('done');
        }, REVEAL_FADE_MS);
      }, EXPAND_COVER_MS);
    };

    const tryScheduleExit = (force = false) => {
      if (waitTimer || (!force && (!pageReady || !logoReady))) return;
      const elapsed = Date.now() - (logoDecodedAt || mountedAt);
      waitTimer = setTimeout(startRevealSequence, Math.max(0, minDelay - elapsed));
    };

    function handlePageLoad() {
      pageReady = true;
      tryScheduleExit();
    }

    const resolveLogoDecode = () => {
      const img = imgRef.current;
      const markReady = () => {
        if (logoReady) return;
        logoReady = true;
        logoDecodedAt = Date.now();
        tryScheduleExit();
      };
      if (img && typeof img.decode === 'function') {
        img.decode().then(markReady, markReady);
      } else {
        markReady();
      }
    };

    markLogoDecodedRef.current = resolveLogoDecode;
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) resolveLogoDecode();
    if (!pageReady) window.addEventListener('load', handlePageLoad, { once: true });
    fallbackTimer = setTimeout(() => tryScheduleExit(true), minDelay + 900);

    return cleanup;
  }, []);

  if (phase === 'done') return null;

  const isExpanding = phase === 'expanding' || phase === 'revealing';
  const isRevealing = phase === 'revealing';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat halaman Trce"
      data-testid="site-splash-loader"
      data-splash-phase={phase}
      aria-hidden={isRevealing}
      className={`fixed inset-0 z-[100] bg-[#061716] flex items-center justify-center overflow-hidden select-none transition-opacity duration-[240ms] ease-out ${
        isRevealing ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
      }`}
    >
      {/* Solid background wash synced near peak zoom so any viewport ratio fills cleanly */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 bg-[#F8F7F9] transition-opacity duration-[260ms] ease-out ${
          isExpanding ? 'opacity-100 delay-[260ms]' : 'opacity-0 delay-0'
        }`}
      />

      <div
        className={`relative z-10 w-36 sm:w-44 aspect-[820/689] origin-[36%_24%] transition-transform duration-[550ms] ease-[cubic-bezier(0.55,0,0.2,1)] ${
          isExpanding ? 'scale-[44]' : 'scale-100'
        }`}
      >
        <div className="trce-splash-logo relative flex h-full w-full items-center justify-center">
          <Image
            ref={imgRef}
            src="/trce-logo-v2.png"
            alt="Logo Trce"
            width={820}
            height={689}
            priority
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            unoptimized
            onLoad={() => markLogoDecodedRef.current?.()}
            className="relative z-10 w-full h-auto object-contain invert brightness-105"
          />
        </div>
      </div>
    </div>
  );
}
