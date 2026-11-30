'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

const BEZEL = 20;

/**
 * Generates an SVG rim displacement data URI for Chromium liquid-glass edge bending.
 */
export function buildSignInLensMap(w: number, h: number): string {
  const r = 30;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="x" x1="0" x2="1"><stop offset="0" stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="${BEZEL / 2.4}"/></filter></defs><rect width="${w}" height="${h}" fill="#000"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#x)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:difference"/><rect x="${BEZEL}" y="${BEZEL}" width="${w - BEZEL * 2}" height="${h - BEZEL * 2}" rx="${r - 8}" fill="#808080" filter="url(#b)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * Returns lightweight fallback lens state (avoids expensive SVG feDisplacementMap backdrop filters).
 */
export function useLiquidGlassPanelLens(_panelRef: RefObject<HTMLDivElement | null>) {
  return { box: { w: 0, h: 0 }, refract: false };
}

/**
 * Drives the spring-animated liquid-glass pill behind the Login / Register switch.
 */
export function useSpringModeDrop(
  trackRef: RefObject<HTMLDivElement | null>,
  dropRef: RefObject<HTMLSpanElement | null>,
  optsRef: RefObject<(HTMLButtonElement | null)[]>,
  activeIndex: number,
  motion: 'full' | 'reduced',
  resetKey: string,
) {
  const spring = useRef({ x: 0, w: 0, vx: 0, tx: 0, tw: 0, raf: 0 });

  const paint = useCallback(() => {
    const s = spring.current;
    const el = dropRef.current;
    if (!el) return;
    const v = Math.abs(s.vx);
    el.style.width = `${s.w}px`;
    el.style.transform = `translateX(${s.x}px) scale(${(1 + Math.min(0.22, v / 2600)).toFixed(3)}, ${(1 - Math.min(0.12, v / 4200)).toFixed(3)})`;
  }, [dropRef]);

  const aim = useCallback(
    (index: number, jump = false) => {
      const btn = optsRef.current[index];
      const s = spring.current;
      if (!btn) return;
      s.tx = btn.offsetLeft;
      s.tw = btn.offsetWidth;

      const reduced =
        motion === 'reduced' ||
        (typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      if (jump || reduced) {
        s.x = s.tx;
        s.w = s.tw;
        s.vx = 0;
        paint();
        return;
      }

      if (s.raf) return;
      let last = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(0.032, (now - last) / 1000);
        last = now;
        s.vx += (-(s.x - s.tx) * 480 - s.vx * 28) * dt;
        s.x += s.vx * dt;
        s.w += (s.tw - s.w) * Math.min(1, dt * 14);
        paint();
        if (Math.abs(s.x - s.tx) < 0.2 && Math.abs(s.vx) < 2) {
          s.x = s.tx;
          s.w = s.tw;
          s.vx = 0;
          paint();
          s.raf = 0;
          return;
        }
        s.raf = requestAnimationFrame(tick);
      };
      s.raf = requestAnimationFrame(tick);
    },
    [motion, optsRef, paint],
  );

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const sync = () => aim(activeIndex, true);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(track);
    return () => ro.disconnect();
  }, [trackRef, activeIndex, aim, resetKey]);

  useEffect(() => {
    aim(activeIndex);
  }, [activeIndex, aim]);

  useEffect(() => {
    const s = spring.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  return { aim };
}
