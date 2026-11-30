'use client';

import * as React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error('Captured by Next.js Global Error:', error.message);
  }, [error]);

  return (
    <html lang="id">
      <body className="min-h-screen trce-page-bg text-[#061716] flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full trce-glass rounded-3xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-100/80 text-red-800 border border-red-200 flex items-center justify-center mx-auto text-xl font-black">
            !
          </div>

          <h1 className="text-xl font-bold text-[#061716]">Terjadi Kesalahan Kritis</h1>

          <p className="text-sm text-[#3D5451]">
            Aplikasi mengalami kendala tak terduga. Silakan muat ulang halaman.
          </p>

          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 bg-[#0F766E] text-white rounded-xl text-sm font-bold hover:bg-[#0B5B55]"
          >
            Muat Ulang
          </button>
        </div>
      </body>
    </html>
  );
}
