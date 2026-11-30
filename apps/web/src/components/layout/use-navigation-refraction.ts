'use client';

import {
  useEffect,
  useId,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';

export type GlassSettings = {
  blur: number;
  opacity: number;
  saturation: number;
  tint: string;
  edge: number;
  distortion: number;
};

export type GlassNavItem = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  badge?: string;
};

export type GlassSidebarItem = GlassNavItem & {
  children?: GlassNavItem[];
};

export type GlassNavGroup = {
  label: string;
  items: GlassSidebarItem[];
};

export type SidebarAccountInfo = {
  id?: string;
  name: string;
  detail: string;
  initials: string;
  href: string;
};

export interface ExpandableGlassSidebarProps {
  groups: GlassNavGroup[];
  activeId?: string;
  navLabel?: string;
  brand?: string;
  brandDetail?: string;
  brandHref?: string;
  brandIcon?: ReactNode;
  expandedBanner?: ReactNode;
  account?: SidebarAccountInfo;
  footerSlot?: ReactNode;
  expanded?: boolean;
  defaultExpanded?: boolean;
  searchable?: boolean;
  selectionLight?: number;
  glass?: Partial<GlassSettings>;
  accent?: string;
  motion?: boolean;
  effects?: { speed?: number };
  className?: string;
  style?: CSSProperties;
  onExpandedChange?: (expanded: boolean) => void;
  onNavigate?: (item: GlassNavItem, event: MouseEvent<HTMLAnchorElement>) => void;
}

export const CLEAR_NAVIGATION_GLASS = {
  blur: 14,
  opacity: 0.16,
  saturation: 1.35,
  edge: 0.85,
  distortion: 20,
};

export const clampEffect = (value = 1): number =>
  Number.isFinite(value) ? Math.max(0, Math.min(1.5, value)) : 1;

export const range = (
  value: number | undefined,
  fallback: number,
  min: number,
  max: number,
): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;

export const navigationSpeed = (speed?: number): number => range(speed, 1, 0.5, 2);

export function buildGlassMaterialStyle(
  glass: Partial<GlassSettings> | undefined,
  accent: string | undefined,
  distortion: number,
  style: CSSProperties | undefined,
): CSSProperties {
  return {
    '--gn-blur': `${range(glass?.blur, CLEAR_NAVIGATION_GLASS.blur, 0, 40)}px`,
    '--gn-opacity': range(glass?.opacity, CLEAR_NAVIGATION_GLASS.opacity, 0.04, 0.95),
    '--gn-saturation': range(glass?.saturation, CLEAR_NAVIGATION_GLASS.saturation, 0.5, 2),
    '--gn-edge': range(glass?.edge, CLEAR_NAVIGATION_GLASS.edge, 0, 1),
    '--gn-bend': distortion / 60,
    ...(glass?.tint ? { '--gn-tint': glass.tint } : {}),
    ...(accent ? { '--gn-accent': accent } : {}),
    ...style,
  } as CSSProperties;
}

export function isPlainNavigation(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey &&
    event.currentTarget.target !== '_blank'
  );
}

export function useNavigationReducedMotion(motion: boolean): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    update();
    return () => media.removeEventListener('change', update);
  }, []);

  return reduced || !motion;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function roundedDist(x: number, y: number, halfW: number, halfH: number, r: number): number {
  const dx = Math.abs(x) - halfW + r;
  const dy = Math.abs(y) - halfH + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function setSvgAttrs(el: SVGElement, values: Record<string, string>): void {
  for (const [key, value] of Object.entries(values)) el.setAttribute(key, value);
}

/**
 * Generates an SVG backdrop displacement lens map matching the floating sidebar bounds.
 */
export function useNavigationRefraction(
  scope: RefObject<HTMLDivElement | null>,
  distortion: number,
): void {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');

  useEffect(() => {
    const root = scope.current;
    const supported =
      typeof navigator !== 'undefined' &&
      /Chrome|Chromium|Edg/.test(navigator.userAgent) &&
      !/CriOS/.test(navigator.userAgent) &&
      typeof CSS !== 'undefined' &&
      CSS.supports('backdrop-filter', 'url(#lens)');
    if (!root || distortion === 0 || !supported) return;

    const pref = window.matchMedia(
      '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)',
    );
    const svg = document.createElementNS(SVG_NS, 'svg');
    setSvgAttrs(svg, { class: 'gn-filter-defs', width: '0', height: '0', 'aria-hidden': 'true' });
    const defs = document.createElementNS(SVG_NS, 'defs');
    svg.append(defs);
    root.append(svg);

    let frame = 0;
    const surfaces = Array.from(root.querySelectorAll<HTMLElement>('[data-gn-lens]'));
    const signatures = new Map<HTMLElement, string>();
    const clear = (s: HTMLElement) => {
      s.style.removeProperty('--gn-displacement');
      s.style.removeProperty('--gn-lens-mask');
      signatures.delete(s);
    };

    function build() {
      frame = 0;
      for (const [index, surface] of surfaces.entries()) {
        const w = surface.offsetWidth;
        const h = surface.offsetHeight;
        if (pref.matches || !w || !h) {
          clear(surface);
          continue;
        }
        const radius = Math.min(
          parseFloat(getComputedStyle(surface).borderTopLeftRadius) || 26,
          w / 2,
          h / 2,
        );
        const sig = `${w}:${h}:${radius}`;
        if (signatures.get(surface) === sig) continue;

        const map = document.createElement('canvas');
        map.width = Math.min(224, Math.ceil(w / 2));
        map.height = Math.min(256, Math.ceil(h / 2));
        const ctx = map.getContext('2d');
        if (!ctx) continue;

        const img = ctx.createImageData(map.width, map.height);
        const bevel = Math.min(18, h / 4);
        const dist = (x: number, y: number) =>
          roundedDist(x - w / 2, y - h / 2, w / 2, h / 2, radius);
        for (let row = 0; row < map.height; row++) {
          for (let col = 0; col < map.width; col++) {
            const x = ((col + 0.5) * w) / map.width;
            const y = ((row + 0.5) * h) / map.height;
            const d = dist(x, y);
            const bend = d < 0 ? Math.sin(Math.min(1, -d / bevel) * Math.PI) : 0;
            const dx = dist(x + 1, y) - dist(x - 1, y);
            const dy = dist(x, y + 1) - dist(x, y - 1);
            const len = Math.hypot(dx, dy) || 1;
            const p = (row * map.width + col) * 4;
            img.data[p] = 128 + (dx / len) * bend * 110;
            img.data[p + 1] = 128 + (dy / len) * bend * 110;
            img.data[p + 2] = 128;
            img.data[p + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);

        const fId = `gn-optics-${id}-${index}`;
        const mId = `${fId}-boundary`;
        const filter = document.createElementNS(SVG_NS, 'filter');
        const lens = document.createElementNS(SVG_NS, 'feImage');
        const disp = document.createElementNS(SVG_NS, 'feDisplacementMap');
        setSvgAttrs(filter, {
          id: fId,
          x: '0',
          y: '0',
          width: '100%',
          height: '100%',
          'color-interpolation-filters': 'sRGB',
        });
        setSvgAttrs(lens, {
          href: map.toDataURL(),
          width: '100%',
          height: '100%',
          preserveAspectRatio: 'none',
          result: 'lens',
        });
        setSvgAttrs(disp, {
          in: 'SourceGraphic',
          in2: 'lens',
          scale: String(distortion),
          xChannelSelector: 'R',
          yChannelSelector: 'G',
        });
        filter.append(lens, disp);
        defs.querySelector(`#${fId}`)?.remove();
        defs.append(filter);

        defs.querySelector(`#${mId}`)?.remove();
        const bounds = document.createElementNS(SVG_NS, 'mask');
        const rect = document.createElementNS(SVG_NS, 'rect');
        setSvgAttrs(bounds, {
          id: mId,
          maskUnits: 'userSpaceOnUse',
          maskContentUnits: 'userSpaceOnUse',
          x: '0',
          y: '0',
          width: String(w),
          height: String(h),
        });
        setSvgAttrs(rect, {
          width: String(w),
          height: String(h),
          rx: String(radius),
          fill: 'white',
        });
        bounds.append(rect);
        defs.append(bounds);

        surface.style.setProperty('--gn-lens-mask', `url(#${mId})`);
        surface.style.setProperty('--gn-displacement', `url(#${fId})`);
        signatures.set(surface, sig);
      }
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(build);
    };
    const obs = new ResizeObserver(schedule);
    surfaces.forEach((s) => obs.observe(s));
    pref.addEventListener('change', schedule);
    root.addEventListener('glass:settled', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      obs.disconnect();
      pref.removeEventListener('change', schedule);
      root.removeEventListener('glass:settled', schedule);
      surfaces.forEach(clear);
      svg.remove();
    };
  }, [scope, id, distortion]);
}
