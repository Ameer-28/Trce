'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useSession } from '@/lib/use-session';
import { useMe } from '@/lib/use-me';
import { ROLE_HOME } from '@/lib/roles';

export interface LandingCtaButtonProps {
  className?: string;
}

export function LandingCtaButton({ className }: LandingCtaButtonProps) {
  const { session, isLoading: isSessionLoading } = useSession();
  const { user, isLoading: isUserLoading } = useMe();

  const defaultClasses =
    'w-full sm:w-auto inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-[#FF7A4D] px-5 py-3.5 text-xs font-extrabold tracking-wider uppercase text-[#061716] shadow-md shadow-[#FF7A4D]/25 hover:bg-[#F26434] transition-all focus-visible:ring-2 focus-visible:ring-[#061716] focus:outline-hidden';

  if (isSessionLoading || (Boolean(session) && isUserLoading)) {
    return <div className="w-48 h-12 rounded-2xl bg-[#0F766E]/20 animate-pulse" />;
  }

  if (session && user) {
    const isConsumer = user.role === 'consumer';
    const targetHref = isConsumer ? '/wardrobe/new' : ROLE_HOME[user.role];
    const targetLabel = isConsumer
      ? 'Buat Kartu Pakaian'
      : user.role === 'collector'
        ? 'Buka Panel Petugas'
        : 'Buka Panel Admin';

    return (
      <Link href={targetHref} className={className || defaultClasses}>
        <span>{targetLabel}</span>
        <ArrowRight className="h-4 w-4 stroke-[2.5]" />
      </Link>
    );
  }

  return (
    <Link href="/register" className={className || defaultClasses}>
      <span>Buat Kartu Pakaian</span>
      <ArrowRight className="h-4 w-4 stroke-[2.5]" />
    </Link>
  );
}
