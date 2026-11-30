'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserCog, X } from 'lucide-react';
import type { UserRole } from '@trce/shared';
import { PROFILE_HOME, type NavItem } from '@/lib/roles';
import { RoleBadge } from '@/components/common/role-badge';

export interface MobileNavProps {
  items: NavItem[];
  role: UserRole;
  isOpen: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  dropPointName?: string | null;
}

/**
 * MobileNav: Drawer navigasi samping untuk perangkat mobile.
 * Dilengkapi dengan trap fokus keyboard, penutupan via tombol Esc,
 * aria-current="page" pada tautan aktif, dan pengembalian fokus ke pemicu (trigger).
 */
export function MobileNav({
  items,
  role,
  isOpen,
  onClose,
  triggerRef,
  dropPointName,
}: MobileNavProps) {
  const pathname = usePathname();
  const currentPath = pathname || '';
  const drawerRef = React.useRef<HTMLDivElement>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);

  const closeAndRestoreFocus = React.useCallback(() => {
    onClose();
    triggerRef.current?.focus();
  }, [onClose, triggerRef]);

  // Focus trap & keyboard handler (Esc)
  React.useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAndRestoreFocus();
        return;
      }

      if (e.key === 'Tab') {
        if (!drawerRef.current) return;
        const focusableElements = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusableElements.length === 0) return;

        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeAndRestoreFocus]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi"
    >
      <div
        className="fixed inset-0 bg-[#061716]/50 backdrop-blur-xs transition-opacity"
        onClick={closeAndRestoreFocus}
        aria-hidden="true"
      />

      <div
        aria-hidden="true"
        className="fixed top-0 right-0 bottom-0 w-full max-w-xs pointer-events-none overflow-hidden"
      >
        <div className="absolute inset-0 bg-[#061716]" />
        <div className="absolute inset-0 bg-[#0F766E] translate-x-1.5" />
      </div>

      <div
        ref={drawerRef}
        className="relative ml-auto flex h-full w-full max-w-xs flex-col trce-page-bg shadow-2xl p-6 overflow-y-auto border-l border-[#0F766E]/30"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#0F766E]/25">
          <div className="flex items-center gap-2">
            <RoleBadge role={role} size="md" />
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeAndRestoreFocus}
            aria-label="Tutup menu navigasi"
            className="rounded-xl p-2 text-[#061716] trce-glass hover:border-[#0F766E]/45 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {dropPointName && (
          <div className="py-2.5 px-3.5 my-3 trce-glass-dark text-white rounded-2xl text-xs font-medium">
            Titik Kumpul Aktif: <span className="font-bold text-[#FF7A4D]">{dropPointName}</span>
          </div>
        )}

        <nav aria-label="Navigasi mobile utama" className="mt-4 flex-1">
          <ul className="space-y-1.5">
            {items.map((item, idx) => {
              const isExactRoot =
                item.href === '/wardrobe' ||
                item.href === '/collector' ||
                item.href === '/admin/drop-points';
              const isActive = isExactRoot
                ? currentPath === item.href
                : currentPath === item.href || currentPath.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={closeAndRestoreFocus}
                    className={`flex items-center justify-between px-4 py-3 text-sm font-bold uppercase tracking-wide rounded-2xl transition-colors min-h-[48px] ${
                      isActive
                        ? 'bg-[#0F766E] text-white shadow-xs'
                        : 'text-[#061716] hover:bg-[#0F766E]/15'
                    }`}
                  >
                    <span className="flex items-baseline gap-2.5">
                      <span
                        className={`font-mono text-[11px] font-bold ${
                          isActive ? 'text-[#E3F3F0]' : 'text-[#3D5451]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-bold">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 pt-3 border-t border-[#0F766E]/20">
            <Link
              href={PROFILE_HOME[role]}
              onClick={closeAndRestoreFocus}
              className="flex items-center gap-2.5 px-4 py-3 text-sm font-bold uppercase tracking-wide rounded-2xl text-[#061716] hover:bg-[#0F766E]/15 transition-colors min-h-[48px]"
            >
              <UserCog className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              <span>Profil &amp; Keamanan</span>
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}
