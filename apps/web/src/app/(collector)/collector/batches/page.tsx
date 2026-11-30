import type { Metadata } from 'next';
import { BatchListView } from '@/features/collector/components/batch-list-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Daftar seluruh batch pengumpulan serat tekstil siap segel dan serah terima.',
};

export default function CollectorBatchesPage() {
  return (
    <div className="space-y-6">
      <header className="border-b border-[#0F766E]/20 pb-5 space-y-2">
        <div className="text-[11px] font-bold tracking-widest uppercase text-[#3D5451]">
          MANAJEMEN BATCH TITIK KUMPUL
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
          Daftar Batch Pengumpulan
        </h1>
        <p className="text-sm text-[#3D5451] max-w-2xl leading-relaxed">
          Pantau komposisi, status segel, dan serah terima setiap batch ke mitra pendaur ulang.
        </p>
      </header>
      <BatchListView />
    </div>
  );
}
