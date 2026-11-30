'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, UserCog } from 'lucide-react';
import { performSignOut } from '@/lib/use-session';
import type { UserProfile } from '@/lib/use-me';

export interface SidebarAccountFooterProps {
  user: UserProfile;
  profileHref?: string;
  isProfileActive?: boolean;
  compact?: boolean;
  triggerId?: string;
}

/**
 * Panel akun inline di bagian bawah sidebar tanpa dropdown:
 * tautan langsung ke Profil & Keamanan beserta tombol Keluar satu klik.
 */
export function SidebarAccountFooter({
  user,
  profileHref = '/wardrobe/profile',
  isProfileActive = false,
  compact = false,
  triggerId,
}: SidebarAccountFooterProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await performSignOut(queryClient);
      router.replace('/login');
    } finally {
      setSigningOut(false);
    }
  };

  const initial = user.display_name?.charAt(0)?.toUpperCase() || 'U';

  if (compact) {
    return (
      <div className="flex flex-col items-center gap-2 w-full">
        <Link
          id={triggerId}
          href={profileHref}
          title={`${user.display_name} — Profil & Keamanan`}
          aria-label={`Profil ${user.display_name}`}
          aria-current={isProfileActive ? 'page' : undefined}
          className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 transition-all focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
            isProfileActive
              ? 'ring-2 ring-[#0F766E] bg-[#E3F3F0]'
              : 'trce-glass hover:border-[#0F766E]/45'
          }`}
        >
          <span className="h-7 w-7 rounded-xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center font-bold text-xs">
            {initial}
          </span>
        </Link>
        <button
          type="button"
          disabled={signingOut}
          aria-label="Keluar"
          title="Keluar"
          onClick={() => void handleSignOut()}
          className="h-11 w-11 rounded-2xl trce-glass-subtle flex items-center justify-center text-red-700 hover:bg-red-50/85 hover:border-red-300 transition-colors cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <Link
        id={triggerId}
        href={profileHref}
        aria-label="Profil & Keamanan"
        aria-current={isProfileActive ? 'page' : undefined}
        className={`flex items-center gap-2.5 rounded-2xl px-3 py-2 min-w-0 transition-all focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
          isProfileActive
            ? 'trce-glass-tan border border-[#0F766E]/40'
            : 'trce-glass hover:border-[#0F766E]/45'
        }`}
      >
        <div className="h-8 w-8 rounded-xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center font-bold text-xs shrink-0">
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[#061716] leading-tight truncate">
            {user.display_name}
          </p>
          <p className="text-[11px] text-[#3D5451] leading-tight truncate mt-0.5">{user.email}</p>
        </div>
        <UserCog className="h-4 w-4 text-[#0F766E] shrink-0" aria-hidden="true" />
      </Link>

      <button
        type="button"
        disabled={signingOut}
        onClick={() => void handleSignOut()}
        className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-2xl trce-glass-subtle px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50/85 hover:border-red-300 transition-colors cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] disabled:opacity-60"
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{signingOut ? 'Keluar...' : 'Keluar'}</span>
      </button>
    </div>
  );
}
