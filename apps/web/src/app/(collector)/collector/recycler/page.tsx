import type { Metadata } from 'next';
import { RecyclerView } from '@/features/recycler/components/recycler-view';

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Verifikasi manifest kiriman tekstil masuk dan komposisi serat murni untuk mitra daur ulang.',
};

export default function CollectorRecyclerPage() {
  return (
    <div className="space-y-6">
      <RecyclerView />
    </div>
  );
}
