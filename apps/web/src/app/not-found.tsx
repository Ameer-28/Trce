'use client';

import Link from 'next/link';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMe } from '@/lib/use-me';
import { ROLE_HOME } from '@/lib/roles';

export default function NotFound() {
  const { user } = useMe();
  const targetHome = user?.role ? ROLE_HOME[user.role] : '/';
  const targetLabel = user?.role ? 'Kembali ke Beranda Anda' : 'Kembali ke Beranda';

  return (
    <div className="min-h-screen trce-page-bg flex items-center justify-center p-4">
      <div className="max-w-md w-full trce-glass rounded-3xl p-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#E3F3F0] border border-[#0F766E]/30 flex items-center justify-center text-[#0F766E] mx-auto mb-4">
          <SearchX className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-[#061716] mb-2">Halaman Tidak Ditemukan</h1>
        <p className="text-sm text-[#3D5451] mb-6">
          Kartu pakaian atau halaman yang Anda cari tidak tersedia atau kodenya salah.
        </p>
        <Link href={targetHome}>
          <Button variant="default" className="gap-2">
            <ArrowLeft className="w-4 h-4" /> {targetLabel}
          </Button>
        </Link>
      </div>
    </div>
  );
}
