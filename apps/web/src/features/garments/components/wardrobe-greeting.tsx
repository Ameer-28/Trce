'use client';

import * as React from 'react';
import { Sparkles } from 'lucide-react';
import { useMe } from '@/lib/use-me';

/**
 * Sapaan personal berbasis nama pengguna pada halaman Dashboard Lemari Pakaian.
 */
export function WardrobeGreeting() {
  const { user, isLoading } = useMe();

  if (isLoading) {
    return (
      <div className="h-7 w-48 rounded-full bg-[#0F766E]/15 animate-pulse" aria-hidden="true" />
    );
  }

  const displayName = user?.display_name?.trim();
  if (!displayName) {
    return null;
  }

  return (
    <div
      data-testid="dashboard-personal-greeting"
      className="inline-flex items-center gap-2 rounded-full bg-[#0F766E]/12 border border-[#0F766E]/25 px-3.5 py-1 text-xs font-bold tracking-wide text-[#0F766E]"
    >
      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Halo, {displayName}</span>
    </div>
  );
}
