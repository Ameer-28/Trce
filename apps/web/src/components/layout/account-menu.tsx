'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, HardHat, LogOut, ShieldCheck, Shirt, UserCog } from 'lucide-react';
import type { UserRole } from '@trce/shared';
import {
  canAccess,
  canSwitchToAdmin,
  canSwitchToCollector,
  PROFILE_HOME,
  ROLE_HOME,
} from '@/lib/roles';
import { performSignOut } from '@/lib/use-session';
import { RoleBadge } from '@/components/common/role-badge';
import type { UserProfile } from '@/lib/use-me';

export interface AccountMenuProps {
  user: UserProfile;
  currentArea: 'consumer' | 'collector' | 'admin' | 'public';
  compact?: boolean;
  menuPlacement?: 'bottom-end' | 'top-start';
  triggerId?: string;
}

export function AccountMenu({
  user,
  currentArea,
  compact = false,
  menuPlacement = 'bottom-end',
  triggerId = 'account-menu-button',
}: AccountMenuProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false);
    }
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSignOutAction = async (target = '/login') => {
    setIsOpen(false);
    await performSignOut(queryClient);
    router.replace(target);
  };

  const role = user.role as UserRole;
  const isCollector = canSwitchToCollector(role);
  const isAdmin = canSwitchToAdmin(role);

  const placementClass =
    menuPlacement === 'top-start'
      ? 'left-0 bottom-full mb-2 origin-bottom-left'
      : 'right-0 mt-2 origin-top-right';

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        id={triggerId}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Menu akun pengguna"
        title={compact ? user.display_name : undefined}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex items-center rounded-2xl trce-glass text-sm font-semibold text-[#061716] hover:border-[#0F766E]/40 transition-all focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] cursor-pointer ${
          compact ? 'h-11 w-11 justify-center p-0' : 'gap-2 px-3 py-1.5'
        }`}
      >
        <div className="h-7 w-7 rounded-xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center font-bold text-xs shrink-0">
          {user.display_name?.charAt(0)?.toUpperCase() || 'U'}
        </div>
        {!compact && (
          <>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-[#061716] leading-tight truncate max-w-[120px]">
                {user.display_name}
              </span>
              <span className="text-xs text-[#3D5451] truncate max-w-[120px]">{user.email}</span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-[#3D5451]" aria-hidden="true" />
          </>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          aria-labelledby={triggerId}
          className={`absolute z-50 w-64 rounded-3xl trce-glass p-2.5 focus:outline-hidden space-y-1 ${placementClass}`}
        >
          <div className="p-2 border-b border-[#0F766E]/20 mb-1 space-y-1">
            <p className="text-xs font-bold text-[#061716] truncate">{user.display_name}</p>
            <p className="text-xs text-[#3D5451] truncate">{user.email}</p>
            <div className="pt-1.5 flex items-center gap-2">
              <RoleBadge role={role} size="sm" />
            </div>
            {user.operator_drop_point_name && (
              <p className="text-xs text-[#3D5451] pt-1 italic truncate">
                Titik kumpul: {user.operator_drop_point_name}
              </p>
            )}
          </div>
          {[
            currentArea !== 'consumer' &&
              canAccess(role, 'consumer') && {
                href: '/wardrobe',
                label: 'Buka Mode Konsumen',
                icon: <Shirt className="h-4 w-4 text-[#061716]" />,
                cls: 'font-semibold text-[#061716] hover:bg-[#0F766E]/15',
              },
            currentArea === 'public' && {
              href: ROLE_HOME[role],
              label:
                role === 'collector'
                  ? 'Buka Panel Petugas'
                  : role === 'admin'
                    ? 'Buka Panel Admin'
                    : 'Buka Lemari Saya',
              icon: <Shirt className="h-4 w-4 text-[#E3F3F0]" />,
              cls: 'font-bold uppercase tracking-wider text-white bg-[#0F766E] hover:bg-[#0B5B55]',
            },
            currentArea !== 'collector' &&
              !(currentArea === 'public' && role === 'collector') &&
              isCollector && {
                href: '/collector',
                label: 'Beralih ke Mode Petugas',
                icon: <HardHat className="h-4 w-4 text-[#061716]" />,
                cls: 'font-bold text-[#061716] bg-[#E3F3F0] hover:bg-[#D1ECE7]',
              },
            isAdmin &&
              currentArea !== 'admin' && {
                href: '/admin/drop-points',
                label: 'Beralih ke Panel Admin',
                icon: <ShieldCheck className="h-4 w-4 text-[#061716]" />,
                cls: 'font-bold text-[#061716] bg-[#E3F3F0] hover:bg-[#D1ECE7]',
              },
            {
              href: PROFILE_HOME[role],
              label: 'Profil & Keamanan',
              icon: <UserCog className="h-4 w-4 text-[#0F766E]" />,
              cls: 'font-semibold text-[#061716] hover:bg-[#0F766E]/15',
            },
          ]
            .filter(
              (
                item,
              ): item is { href: string; label: string; icon: React.JSX.Element; cls: string } =>
                Boolean(item),
            )
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs transition-colors ${item.cls}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          <div className="border-t border-[#0F766E]/20 pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => handleSignOutAction('/login')}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50/80 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
