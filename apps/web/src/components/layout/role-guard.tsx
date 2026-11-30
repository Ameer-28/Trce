'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, LogIn, LogOut, ShieldAlert } from 'lucide-react';
import { canAccess, ROLE_HOME, type RoleArea } from '@/lib/roles';
import { useMe } from '@/lib/use-me';
import { ROLE_LABELS } from '@/lib/labels';
import { RoleBadge } from '@/components/common/role-badge';
import { Button } from '@/components/ui/button';

export interface RoleGuardProps {
  allowedArea: RoleArea;
  children: React.ReactNode;
}

/**
 * Skeleton loading state saat memeriksa hak akses pengguna (useMe).
 * Mencegah flicker konten khusus peran sebelum status terverifikasi (DoD F-075 / Spec 5).
 */
export function RoleGuardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memeriksa hak akses akun..."
      className="min-h-screen trce-page-bg flex flex-col"
    >
      {/* Header skeleton */}
      <div className="h-20 trce-glass-header px-4 sm:px-8 lg:px-12 flex items-center justify-between animate-pulse">
        <div className="flex items-center gap-3">
          <div className="h-9 w-12 bg-[#0F766E]/25 rounded-xl" />
          <div className="h-5 w-24 bg-[#0F766E]/25 rounded-xl" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-8 w-24 bg-[#0F766E]/25 rounded-xl" />
          <div className="h-8 w-8 bg-[#0F766E]/25 rounded-xl" />
        </div>
      </div>

      {/* Body skeleton */}
      <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-8 space-y-6 animate-pulse">
        <div className="h-9 w-64 bg-[#0F766E]/25 rounded-2xl" />
        <div className="h-4 w-96 max-w-full bg-[#0F766E]/25 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          <div className="h-36 trce-glass rounded-3xl" />
          <div className="h-36 trce-glass rounded-3xl" />
          <div className="h-36 trce-glass rounded-3xl" />
        </div>
        <div className="h-64 trce-glass rounded-3xl" />
      </div>
      <span className="sr-only">Memeriksa hak akses...</span>
    </div>
  );
}

/**
 * Tampilan S-21: Akses Ditolak untuk pengguna dengan peran yang tidak sesuai.
 */
export function AccessDeniedView({
  allowedArea,
  currentRole,
}: {
  allowedArea: RoleArea;
  currentRole: import('@trce/shared').UserRole;
}) {
  const targetTitle =
    allowedArea === 'admin'
      ? 'Administrator'
      : allowedArea === 'collector'
        ? 'Petugas Titik Kumpul'
        : 'Konsumen';

  return (
    <div className="min-h-screen trce-page-bg flex items-center justify-center p-4">
      <main
        id="main-content"
        className="max-w-md w-full trce-glass rounded-3xl p-6 sm:p-8 text-center space-y-6"
      >
        <div className="inline-flex items-center justify-center p-3.5 bg-red-100/80 border border-red-200 text-red-800 rounded-2xl">
          <ShieldAlert className="w-9 h-9" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1
            className="text-2xl font-black text-[#061716] uppercase tracking-tight"
            data-testid="access-denied-heading"
          >
            Anda Tidak Punya Akses
          </h1>
          <p className="text-sm text-[#3D5451] leading-relaxed">
            Halaman ini dikhususkan untuk area <strong>{targetTitle}</strong>. Akun Anda saat ini
            terdaftar dengan peran:
          </p>
          <div className="pt-2 flex justify-center">
            <RoleBadge role={currentRole} size="lg" />
          </div>
        </div>

        <div className="pt-4 border-t border-[#0F766E]/20 flex flex-col gap-2.5">
          <Button
            asChild
            className="w-full rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white text-xs font-bold uppercase tracking-widest"
          >
            <Link href={ROLE_HOME[currentRole]} className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              <span>{`Ke Beranda ${ROLE_LABELS[currentRole]?.title || currentRole}`}</span>
            </Link>
          </Button>

          {canAccess(currentRole, 'consumer') && currentRole !== 'consumer' && (
            <Button
              asChild
              variant="outline"
              className="w-full rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              <Link href="/wardrobe">Beralih ke Mode Konsumen</Link>
            </Button>
          )}

          <form action="/logout" method="POST" className="w-full">
            <Button
              type="submit"
              variant="ghost"
              className="w-full rounded-xl text-[#3D5451] hover:text-red-700 text-xs font-semibold"
            >
              <LogOut className="w-4 h-4 mr-2" />
              <span>Keluar</span>
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}

/**
 * RoleGuard: Melindungi UX shell layout route group berdasarkan status login dan izin peran.
 */
export function RoleGuard({ allowedArea, children }: RoleGuardProps) {
  const pathname = usePathname();
  const { user, role, isLoading } = useMe();

  // 1. Tampilkan skeleton selama query profil masih dimuat
  if (isLoading) {
    return <RoleGuardSkeleton />;
  }

  // 2. Jika belum login, tampilkan layar permintaan masuk
  if (!user || !role) {
    const nextUrl = pathname ? `/login?next=${encodeURIComponent(pathname)}` : '/login';
    return (
      <div className="min-h-screen trce-page-bg flex items-center justify-center p-4">
        <div className="max-w-md w-full trce-glass rounded-3xl p-6 sm:p-8 text-center space-y-6">
          <div className="h-12 w-12 rounded-2xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center mx-auto">
            <LogIn className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-black text-[#061716] uppercase tracking-tight">
              Autentikasi Diperlukan
            </h1>
            <p className="text-sm text-[#3D5451]">
              Silakan masuk terlebih dahulu untuk mengakses fitur ini.
            </p>
          </div>
          <Button
            asChild
            className="w-full rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white text-xs font-bold uppercase tracking-widest"
          >
            <Link href={nextUrl}>Masuk Sekarang</Link>
          </Button>
        </div>
      </div>
    );
  }

  // 3. Jika peran tidak memiliki izin membuka area ini, tampilkan S-21 Access Denied
  if (!canAccess(role, allowedArea)) {
    return <AccessDeniedView allowedArea={allowedArea} currentRole={role} />;
  }

  // 4. Hak akses valid -> render konten anak
  return <>{children}</>;
}
