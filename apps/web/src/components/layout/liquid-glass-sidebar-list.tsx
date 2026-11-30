'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import type { MouseEvent, RefObject } from 'react';
import type { GlassNavGroup, GlassNavItem } from './use-navigation-refraction';

interface LiquidGlassSidebarListProps {
  bodyRef: RefObject<HTMLElement | null>;
  markerRef: RefObject<HTMLDivElement | null>;
  bodyId: string;
  navLabel: string;
  groups: GlassNavGroup[];
  activeId?: string;
  expanded: boolean;
  query: string;
  closedGroups: Set<string>;
  onToggleGroup: (id: string) => void;
  onNavigate: (item: GlassNavItem, event: MouseEvent<HTMLAnchorElement>) => void;
}

export function LiquidGlassSidebarList({
  bodyRef,
  markerRef,
  bodyId,
  navLabel,
  groups,
  activeId,
  expanded,
  query,
  closedGroups,
  onToggleGroup,
  onNavigate,
}: LiquidGlassSidebarListProps) {
  const filtered = groups.map((group) => ({
    label: group.label,
    items: group.items.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.children?.some((child) => child.label.toLowerCase().includes(query)),
    ),
  }));
  const hasResults = filtered.some((group) => group.items.length > 0);

  return (
    <nav className="gn-sidebar-body" ref={bodyRef} id={bodyId} aria-label={navLabel}>
      <div className="gn-sidebar-selection" ref={markerRef} aria-hidden="true" />
      {filtered
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <div className="gn-sidebar-group" key={group.label}>
            {expanded && <p>{group.label}</p>}
            <ul aria-label={group.label}>
              {group.items.map((item) => {
                const children = item.label.toLowerCase().includes(query)
                  ? item.children
                  : item.children?.filter((child) => child.label.toLowerCase().includes(query));
                const open = expanded && (!!query || !closedGroups.has(item.id));
                const childIsCurrent = item.children?.some((child) => child.id === activeId);
                const current = item.id === activeId;
                const currentBranch = childIsCurrent && !open;
                const panelId = `${bodyId}-${encodeURIComponent(item.id)}`;

                return (
                  <li key={item.id}>
                    <div className="gn-sidebar-row">
                      <Link
                        href={item.href}
                        data-selected={current || !!currentBranch}
                        aria-label={item.badge ? `${item.label}, ${item.badge}` : item.label}
                        aria-current={current ? 'page' : currentBranch ? 'location' : undefined}
                        onClick={(event) => onNavigate(item, event)}
                      >
                        <span className="gn-sidebar-icon" aria-hidden="true">
                          {item.icon}
                        </span>
                        <span className="gn-sidebar-label" aria-hidden="true">
                          {item.label}
                        </span>
                        {expanded && item.badge && (
                          <span className="gn-sidebar-badge" aria-hidden="true" />
                        )}
                      </Link>
                      {expanded && !!children?.length && !query && (
                        <button
                          type="button"
                          className="gn-sidebar-disclosure"
                          aria-label={`Submenu ${item.label}`}
                          aria-expanded={open}
                          aria-controls={panelId}
                          onClick={() => onToggleGroup(item.id)}
                        >
                          <ChevronDown aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    {!!children?.length && (
                      <ul className="gn-sidebar-children" id={panelId} hidden={!open}>
                        {children.map((child) => (
                          <li key={child.id}>
                            <Link
                              href={child.href}
                              aria-current={child.id === activeId ? 'page' : undefined}
                              data-selected={child.id === activeId}
                              onClick={(event) => onNavigate(child, event)}
                            >
                              <span className="gn-sidebar-icon" aria-hidden="true">
                                {child.icon}
                              </span>
                              <span className="gn-sidebar-label">{child.label}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      <p role="status" className={hasResults ? 'gn-sr-only' : 'gn-sidebar-empty'}>
        {!hasResults && (query ? 'Halaman tidak ditemukan. Coba kata lain.' : 'Belum ada halaman.')}
        {hasResults && query && 'Menampilkan halaman yang cocok.'}
      </p>
    </nav>
  );
}
