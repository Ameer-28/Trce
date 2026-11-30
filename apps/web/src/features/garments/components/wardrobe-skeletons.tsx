import * as React from 'react';
import { Card } from '@/components/ui/card';

/**
 * Kerangka UI (skeleton) menyerupai kartu skor sirkularitas agar tata letak dashboard tidak meloncat saat data dimuat.
 */
export function CircularityCardSkeleton() {
  return (
    <Card
      aria-busy="true"
      aria-label="Memuat ringkasan sirkularitas"
      className="overflow-hidden rounded-3xl"
    >
      <div className="trce-hero-bg p-5 sm:p-7 border-b border-white/15 animate-pulse">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="h-6 w-36 rounded-full bg-white/15" />
              <div className="h-4 w-20 rounded-full bg-white/10 hidden sm:block" />
            </div>
            <div className="h-9 w-52 rounded-xl bg-white/20" />
          </div>
          <div className="space-y-2 w-full sm:w-56">
            <div className="h-3.5 w-32 rounded-full bg-white/15 sm:ml-auto" />
            <div className="h-2.5 w-full rounded-full bg-white/15" />
          </div>
        </div>
      </div>
      <div className="p-4 sm:p-6 grid grid-cols-2 sm:grid-cols-4 gap-3 animate-pulse">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="rounded-2xl trce-glass-subtle p-3 space-y-2">
            <div className="h-3 w-20 rounded-full bg-[#0F766E]/20" />
            <div className="h-6 w-12 rounded-lg bg-[#0F766E]/25" />
          </div>
        ))}
      </div>
    </Card>
  );
}

/**
 * Kerangka UI (skeleton) 6 kartu lemari pakaian sesuai bentuk GarmentCard asli.
 */
export function WardrobeGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat daftar pakaian..."
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="trce-glass rounded-3xl p-5 space-y-4 animate-pulse">
          <div className="flex items-center justify-between gap-2">
            <div className="h-6 w-28 rounded-full bg-[#0F766E]/20" />
            <div className="h-6 w-16 rounded-full bg-[#0F766E]/15" />
          </div>
          <div className="h-40 w-full rounded-2xl bg-[#0F766E]/10" />
          <div className="space-y-2">
            <div className="h-6 w-3/4 rounded-xl bg-[#0F766E]/20" />
            <div className="h-4 w-1/2 rounded-lg bg-[#0F766E]/15" />
          </div>
          <div className="h-14 w-full rounded-2xl trce-glass-subtle" />
          <div className="flex gap-2">
            <div className="h-10 flex-1 rounded-xl bg-[#0F766E]/20" />
            <div className="h-10 w-20 rounded-xl bg-[#0F766E]/15" />
          </div>
        </div>
      ))}
      <span className="sr-only">Memuat daftar pakaian Anda...</span>
    </div>
  );
}
