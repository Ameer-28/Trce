'use client';

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import type { GlassNavGroup } from './use-navigation-refraction';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(Flip);
}

interface UseSidebarAnimationsParams {
  scopeRef: RefObject<HTMLDivElement | null>;
  rootRef: RefObject<HTMLElement | null>;
  bodyRef: RefObject<HTMLElement | null>;
  markerRef: RefObject<HTMLDivElement | null>;
  searchBoxRef: RefObject<HTMLDivElement | null>;
  toggleButtonRef: RefObject<HTMLButtonElement | null>;
  expanded: boolean;
  activeId?: string;
  query: string;
  closedGroups: Set<string>;
  groups: GlassNavGroup[];
  reduced: boolean;
  speed: number;
  onResetSearch: () => void;
}

/**
 * Coordinates GSAP Flip collapse/expand transitions, active selection pill glide,
 * scroll edge fade states, and collapse focus management for the floating sidebar.
 */
export function useSidebarAnimations({
  scopeRef,
  rootRef,
  bodyRef,
  markerRef,
  searchBoxRef,
  toggleButtonRef,
  expanded,
  activeId,
  query,
  closedGroups,
  groups,
  reduced,
  speed,
  onResetSearch,
}: UseSidebarAnimationsParams) {
  const flipState = useRef<ReturnType<typeof Flip.getState> | null>(null);

  const captureFlipSnapshot = () => {
    if (rootRef.current && !reduced) {
      flipState.current = Flip.getState(rootRef.current);
    }
  };

  useEffect(() => {
    if (expanded) return;
    onResetSearch();
    const active = document.activeElement;
    if (
      searchBoxRef.current?.contains(active) ||
      (bodyRef.current?.contains(active) &&
        (active instanceof HTMLButtonElement || active?.closest('.gn-sidebar-children')))
    ) {
      toggleButtonRef.current?.focus();
    }
  }, [expanded, onResetSearch, searchBoxRef, bodyRef, toggleButtonRef]);

  useLayoutEffect(() => {
    const snapshot = flipState.current;
    flipState.current = null;
    if (snapshot && rootRef.current && !reduced) {
      const ctx = gsap.context(() => {
        Flip.from(snapshot, {
          targets: rootRef.current,
          duration: 0.5 / speed,
          ease: 'power2.inOut',
          scale: false,
          onComplete: () => scopeRef.current?.dispatchEvent(new CustomEvent('glass:settled')),
        });
      }, rootRef);
      return () => ctx.revert();
    }
    if (reduced && rootRef.current) {
      Flip.killFlipsOf(rootRef.current, true);
    }
  }, [expanded, reduced, speed, rootRef, scopeRef]);

  useEffect(() => {
    const list = bodyRef.current;
    const light = markerRef.current;
    if (!list || !light) return;
    let tween: gsap.core.Tween | undefined;

    const updateEdges = () => {
      const remaining = list.scrollHeight - list.clientHeight;
      list.dataset.scrollable = String(remaining > 1);
      list.dataset.scrollStart = String(list.scrollTop > 1);
      list.dataset.scrollEnd = String(remaining - list.scrollTop > 1);
    };

    const updateSelectionMarker = () => {
      updateEdges();
      const selected = list.querySelector<HTMLElement>('[data-selected="true"]');
      tween?.kill();
      if (!selected) {
        light.style.opacity = '0';
        return;
      }
      let top = 0;
      for (
        let node: HTMLElement | null = selected;
        node && node !== list;
        node = node.offsetParent as HTMLElement | null
      ) {
        top += node.offsetTop;
      }
      const animate = !reduced && light.style.opacity === '1';
      tween = gsap.to(light, {
        y: top,
        height: selected.offsetHeight,
        opacity: 1,
        duration: animate ? 0.4 / speed : 0,
        ease: 'power2.out',
      });
    };

    updateSelectionMarker();
    const resize = new ResizeObserver((entries) => {
      if (entries.some((entry) => entry.target === list)) updateSelectionMarker();
    });
    resize.observe(list);
    list.addEventListener('scroll', updateEdges, { passive: true });
    return () => {
      resize.disconnect();
      list.removeEventListener('scroll', updateEdges);
      tween?.kill();
    };
  }, [activeId, query, expanded, closedGroups, groups, reduced, speed, bodyRef, markerRef]);

  return { captureFlipSnapshot };
}
