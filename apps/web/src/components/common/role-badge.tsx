'use client';

import * as React from 'react';
import type { UserRole } from '@trce/shared';
import { HardHat, ShieldCheck, User } from 'lucide-react';
import { ROLE_LABELS } from '@/lib/labels';

export interface RoleBadgeProps {
  role: UserRole;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * RoleBadge: Penanda visual peran pengguna yang wajib memuat ikon + teks.
 * Memenuhi kontras >= 4.5:1 dan tidak hanya mengandalkan warna (aksesibilitas WCAG 2.1 AA).
 */
export function RoleBadge({ role, className = '', size = 'md' }: RoleBadgeProps) {
  const roleInfo = ROLE_LABELS[role] ?? {
    title: role,
    badge: role,
    description: '',
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-bold',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-bold',
  }[size];

  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-3.5 w-3.5',
    lg: 'h-4 w-4',
  }[size];

  let colorClasses = '';
  let IconComponent = User;

  switch (role) {
    case 'collector':
      // Teal Muda kontras tinggi: teks Tinta Malam #061716 di atas #E3F3F0 > 15:1
      colorClasses =
        'bg-[#E3F3F0] text-[#061716] border border-[#0F766E]/35 backdrop-blur-sm shadow-2xs';
      IconComponent = HardHat;
      break;
    case 'admin':
      // Tinta Malam solid dengan aksen Jingga Benang #FF7A4D > 6.9:1
      colorClasses = 'bg-[#061716] text-[#FF7A4D] border border-[#0F766E]/45 shadow-2xs';
      IconComponent = ShieldCheck;
      break;
    case 'consumer':
    default:
      // Teal Daur tint frosted: teks Tinta Malam #061716 > 12:1
      colorClasses =
        'bg-[#0F766E]/12 text-[#061716] border border-[#0F766E]/30 backdrop-blur-sm shadow-2xs';
      IconComponent = User;
      break;
  }

  return (
    <span
      role="status"
      aria-label={`Peran: ${roleInfo.title}`}
      className={`inline-flex items-center rounded-full font-semibold tracking-wide transition-colors ${sizeClasses} ${colorClasses} ${className}`}
    >
      <IconComponent className={`${iconSizes} shrink-0`} aria-hidden="true" />
      <span>{roleInfo.badge}</span>
    </span>
  );
}
