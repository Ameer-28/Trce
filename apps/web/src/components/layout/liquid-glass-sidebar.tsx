'use client';

import * as React from 'react';
import '@/styles/liquid-glass-sidebar.css';
import { useCallback, useId, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  LiquidGlassSidebarBrand,
  LiquidGlassSidebarFooter,
  LiquidGlassSidebarSearch,
} from './liquid-glass-sidebar-chrome';
import { LiquidGlassSidebarList } from './liquid-glass-sidebar-list';
import { useSidebarAnimations } from './use-sidebar-animations';
import {
  buildGlassMaterialStyle,
  clampEffect,
  CLEAR_NAVIGATION_GLASS,
  isPlainNavigation,
  navigationSpeed,
  range,
  useNavigationReducedMotion,
  useNavigationRefraction,
  type ExpandableGlassSidebarProps,
  type GlassNavItem,
} from './use-navigation-refraction';

export type { ExpandableGlassSidebarProps };

export function LiquidGlassExpandableSidebar(props: ExpandableGlassSidebarProps) {
  const {
    groups,
    activeId,
    navLabel,
    brand = 'Trce',
    brandDetail,
    brandHref = '/',
    brandIcon,
    expandedBanner,
    account,
    footerSlot,
    expanded: controlled,
    defaultExpanded = true,
    searchable = true,
    onExpandedChange,
    onNavigate,
    motion = true,
    selectionLight = 1,
    glass,
    accent,
    effects,
    className = '',
    style,
  } = props;

  const [localExpanded, setLocalExpanded] = useState(defaultExpanded);
  const [search, setSearch] = useState('');
  const [closedGroups, setClosedGroups] = useState<Set<string>>(() => new Set());
  const expanded = controlled ?? localExpanded;
  const query = expanded ? search.trim().toLowerCase() : '';

  const scopeRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const bodyId = useId();
  const reduced = useNavigationReducedMotion(motion);
  const speed = navigationSpeed(effects?.speed);
  const distortion = range(glass?.distortion, CLEAR_NAVIGATION_GLASS.distortion, 0, 60);

  useNavigationRefraction(scopeRef, distortion);

  const resetSearch = useCallback(() => setSearch(''), []);
  const { captureFlipSnapshot } = useSidebarAnimations({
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
    onResetSearch: resetSearch,
  });

  const handleToggle = () => {
    captureFlipSnapshot();
    if (controlled === undefined) setLocalExpanded(!expanded);
    onExpandedChange?.(!expanded);
  };

  const handleToggleGroup = (id: string) => {
    setClosedGroups((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleNavigate = (item: GlassNavItem, event: MouseEvent<HTMLAnchorElement>) => {
    if (isPlainNavigation(event)) onNavigate?.(item, event);
  };

  const materialStyle = buildGlassMaterialStyle(glass, accent, distortion, style);

  return (
    <aside
      data-collapsed={expanded ? 'false' : 'true'}
      className="hidden md:block shrink-0 z-40 sticky top-3 self-start ml-3 my-3"
    >
      <div
        ref={scopeRef}
        className={`gn-scope ${className}`}
        data-motion={motion ? 'on' : 'off'}
        style={materialStyle}
      >
        <div
          className="gn-sidebar"
          ref={rootRef}
          data-expanded={expanded}
          style={{ '--gn-strength': clampEffect(selectionLight) } as CSSProperties}
        >
          <div
            className="gn-sidebar-surface gn-material"
            data-gn-lens="sidebar"
            aria-hidden="true"
          />
          <LiquidGlassSidebarBrand
            brand={brand}
            brandDetail={brandDetail}
            brandHref={brandHref}
            brandIcon={brandIcon}
            expanded={expanded}
            bodyId={bodyId}
            toggleButtonRef={toggleButtonRef}
            onToggle={handleToggle}
          />
          {expanded && expandedBanner}
          {searchable && (
            <LiquidGlassSidebarSearch
              expanded={expanded}
              search={search}
              searchBoxRef={searchBoxRef}
              inputRef={inputRef}
              onSearchChange={setSearch}
            />
          )}
          <LiquidGlassSidebarList
            bodyRef={bodyRef}
            markerRef={markerRef}
            bodyId={bodyId}
            navLabel={navLabel || `Navigasi ${brand}`}
            groups={groups}
            activeId={activeId}
            expanded={expanded}
            query={query}
            closedGroups={closedGroups}
            onToggleGroup={handleToggleGroup}
            onNavigate={handleNavigate}
          />
          <LiquidGlassSidebarFooter
            footerSlot={footerSlot}
            account={account}
            activeId={activeId}
            expanded={expanded}
            onNavigate={handleNavigate}
          />
        </div>
      </div>
    </aside>
  );
}
