'use client';

import React from 'react';
import { DropOffWizard } from '@/features/collector/components/drop-off-wizard';

export default function CollectorDashboardPage() {
  return (
    <div className="space-y-8">
      <header className="border-b border-[#0F766E]/20 pb-6 space-y-2">
        <div className="text-[11px] font-bold tracking-widest uppercase text-[#3D5451]">
          OPERASIONAL TITIK KUMPUL SIRKULAR
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
          Dasbor Petugas Titik Kumpul (Collector)
        </h1>
        <p className="text-sm text-[#3D5451] max-w-2xl leading-relaxed">
          Pencatatan serah-terima pakaian, verifikasi label komposisi, dan alokasi otomatis ke batch
          sesuai rute akhir masa pakai.
        </p>
      </header>

      <DropOffWizard />
    </div>
  );
}
