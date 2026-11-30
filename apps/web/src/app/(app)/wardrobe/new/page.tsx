'use client';

import { useRouter } from 'next/navigation';
import { BackLink } from '@/components/common/back-link';
import { GarmentForm } from '@/features/garments/components/garment-form';

export default function NewGarmentPage() {
  const router = useRouter();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-3 pb-5 border-b border-[#0F766E]/20">
        <BackLink className="mb-0" />
        <div className="text-[11px] font-bold tracking-widest uppercase text-[#3D5451]">
          PENDAFTARAN PASPOR DIGITAL BARU
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
          Buat Kartu Pakaian Baru
        </h1>
        <p className="text-sm text-[#3D5451] leading-relaxed">
          Catat identitas bahan dan komposisi serat pakaian Anda untuk mendukung sirkularitas
          tekstil.
        </p>
      </div>

      <GarmentForm
        onSuccess={() => {
          router.push('/wardrobe');
        }}
        onCancel={() => {
          router.back();
        }}
      />
    </div>
  );
}
