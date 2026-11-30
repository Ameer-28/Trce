import type { Metadata } from 'next';
import { WardrobeView } from '@/features/garments/components/wardrobe-view';
import { WardrobeGreeting } from '@/features/garments/components/wardrobe-greeting';

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Kelola Kartu Pakaian Anda, cetak kode QR hangtag, dan temukan rekomendasi rute sirkular.',
};

export default function WardrobePage() {
  return (
    <div className="space-y-6">
      <header className="pb-6 border-b border-[#0F766E]/20 space-y-2">
        <WardrobeGreeting />
        <div className="text-[11px] font-bold tracking-widest uppercase text-[#3D5451]">
          KOLEKSI &amp; PASPOR DIGITAL PRIBADI
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
          Lemari Pakaian Saya
        </h1>
        <p className="text-sm sm:text-base text-[#3D5451] max-w-2xl leading-relaxed">
          Kelola Kartu Pakaian Anda, cetak kode QR hangtag, dan temukan rekomendasi rute sirkular.
        </p>
      </header>

      {/* Interactive Wardrobe Component */}
      <WardrobeView />
    </div>
  );
}
