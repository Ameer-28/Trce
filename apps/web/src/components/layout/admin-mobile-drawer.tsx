'use client';

import * as React from 'react';
import Link from 'next/link';
import { Shirt, X } from 'lucide-react';
import { RoleBadge } from '@/components/common/role-badge';

export interface AdminMobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  renderNavLinks: (onItemClick?: () => void) => React.ReactNode;
}

export function AdminMobileDrawer({ isOpen, onClose, renderNavLinks }: AdminMobileDrawerProps) {
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const drawerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;

    closeButtonRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        if (!drawerRef.current) return;
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi admin"
    >
      <div
        className="fixed inset-0 bg-[#061716]/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={drawerRef}
        className="relative mr-auto flex h-full w-full max-w-xs flex-col trce-page-bg shadow-2xl p-5 overflow-y-auto border-r border-[#0F766E]/25"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#0F766E]/25">
          <div className="flex items-center gap-2">
            <RoleBadge role="admin" size="md" />
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup navigasi admin"
            className="rounded-xl p-2 text-[#3D5451] hover:bg-[#0F766E]/15 hover:text-[#061716] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex-1">
          {renderNavLinks(onClose)}

          <div className="mt-6 pt-4 border-t border-[#0F766E]/25">
            <Link
              href="/wardrobe"
              onClick={onClose}
              className="flex items-center gap-3 px-3.5 py-2.5 text-sm font-semibold text-[#061716] hover:bg-[#0F766E]/15 rounded-xl transition-colors"
            >
              <Shirt className="h-4 w-4 text-[#061716]" />
              <span>Mode Konsumen</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
