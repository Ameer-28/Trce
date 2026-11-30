'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMe } from '@/lib/use-me';
import { ROLE_HOME } from '@/lib/roles';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { user } = useMe();
  const targetHome = user?.role ? ROLE_HOME[user.role] : '/';
  const targetLabel = user?.role ? 'Ke Beranda Anda' : 'Ke Beranda';
  React.useEffect(() => {
    // Catat error teknis secara internal (tanpa membocorkan PII pengguna)
    console.error('Captured by Next.js Root Error Boundary:', error.message);
  }, [error]);

  return (
    <div className="min-h-screen trce-page-bg flex items-center justify-center p-4">
      <div className="max-w-md w-full trce-glass rounded-3xl p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#E3F3F0] border border-[#0F766E]/35 flex items-center justify-center text-[#0F766E] mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-[#061716] tracking-tight">
            Terjadi Kendala Sistem
          </h1>
          <p className="text-sm text-[#3D5451] leading-relaxed">
            Maaf, kami mengalami kendala teknis saat memproses halaman ini. Data Anda tetap aman.
          </p>
        </div>

        {error.digest && (
          <p className="text-xs font-mono text-[#061716] trce-glass-subtle py-1.5 px-3 rounded-xl">
            ID Referensi: {error.digest}
          </p>
        )}

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
          <Button
            type="button"
            variant="default"
            onClick={() => reset()}
            className="w-full sm:w-auto gap-1.5 font-bold"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </Button>

          <Link href={targetHome} className="w-full sm:w-auto">
            <Button type="button" variant="outline" className="w-full sm:w-auto gap-1.5">
              <ArrowLeft className="w-4 h-4" />
              <span>{targetLabel}</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
