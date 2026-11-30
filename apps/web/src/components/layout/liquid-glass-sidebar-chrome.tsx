'use client';

import * as React from 'react';
import Link from 'next/link';
import type { MouseEvent, ReactNode, RefObject } from 'react';
import {
  ArrowLeftToLine,
  ArrowRightFromLine,
  ChevronRight,
  PanelsTopLeft,
  Search,
  X,
} from 'lucide-react';
import type { GlassNavItem, SidebarAccountInfo } from './use-navigation-refraction';

export type { SidebarAccountInfo };

interface BrandProps {
  brand: string;
  brandDetail?: string;
  brandHref: string;
  brandIcon?: ReactNode;
  expanded: boolean;
  bodyId: string;
  toggleButtonRef: RefObject<HTMLButtonElement | null>;
  onToggle: () => void;
}

export function LiquidGlassSidebarBrand({
  brand,
  brandDetail,
  brandHref,
  brandIcon,
  expanded,
  bodyId,
  toggleButtonRef,
  onToggle,
}: BrandProps) {
  return (
    <div className="gn-sidebar-brand">
      <Link
        href={brandHref}
        className="gn-sidebar-brand-link"
        aria-label={brandDetail ? `${brand} — ${brandDetail}` : brand}
        title={!expanded && brandDetail ? `${brand} · ${brandDetail}` : undefined}
      >
        <span className="gn-sidebar-mark" aria-hidden="true">
          {brandIcon ?? <PanelsTopLeft />}
        </span>
        {expanded && (
          <div className="gn-sidebar-brand-copy">
            <strong>{brand}</strong>
            {brandDetail && <small>{brandDetail}</small>}
          </div>
        )}
      </Link>
      <button
        type="button"
        ref={toggleButtonRef}
        data-testid="sidebar-collapse-toggle"
        aria-expanded={expanded}
        aria-controls={bodyId}
        aria-label={expanded ? 'Kecilkan sidebar' : 'Perluas sidebar'}
        title={expanded ? 'Kecilkan sidebar' : 'Perluas sidebar'}
        onClick={onToggle}
      >
        {expanded ? (
          <ArrowLeftToLine aria-hidden="true" />
        ) : (
          <ArrowRightFromLine aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

interface SearchProps {
  expanded: boolean;
  search: string;
  searchBoxRef: RefObject<HTMLDivElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
}

export function LiquidGlassSidebarSearch({
  expanded,
  search,
  searchBoxRef,
  inputRef,
  onSearchChange,
}: SearchProps) {
  return (
    <div className="gn-sidebar-search" hidden={!expanded} ref={searchBoxRef}>
      <Search aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        aria-label="Cari halaman"
        placeholder="Cari halaman..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !search) return;
          event.preventDefault();
          event.stopPropagation();
          onSearchChange('');
          inputRef.current?.focus();
        }}
      />
      {search && (
        <button
          type="button"
          aria-label="Hapus pencarian"
          onClick={() => {
            onSearchChange('');
            inputRef.current?.focus();
          }}
        >
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

interface FooterProps {
  footerSlot?: ReactNode;
  account?: SidebarAccountInfo;
  activeId?: string;
  expanded: boolean;
  onNavigate: (item: GlassNavItem, event: MouseEvent<HTMLAnchorElement>) => void;
}

export function LiquidGlassSidebarFooter({
  footerSlot,
  account,
  activeId,
  expanded,
  onNavigate,
}: FooterProps) {
  if (!footerSlot && !account) return null;
  const isCurrentAccount = account?.id !== undefined && account.id === activeId;

  return (
    <div className="gn-sidebar-footer">
      {footerSlot ??
        (account && (
          <Link
            className="gn-sidebar-account"
            href={account.href}
            aria-label={expanded ? undefined : account.name}
            aria-current={isCurrentAccount ? 'page' : undefined}
            onClick={(event) => {
              if (account.id) {
                onNavigate(
                  { id: account.id, label: account.name, href: account.href, icon: null },
                  event,
                );
              }
            }}
          >
            <span className="gn-sidebar-avatar" aria-hidden="true">
              {account.initials}
            </span>
            <span className="gn-sidebar-label" aria-hidden={!expanded || undefined}>
              <strong>{account.name}</strong> <small>{account.detail}</small>
            </span>
            {expanded && <ChevronRight aria-hidden="true" />}
          </Link>
        ))}
    </div>
  );
}
