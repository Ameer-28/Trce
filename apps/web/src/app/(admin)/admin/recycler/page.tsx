import type { Metadata } from 'next';
import { RecyclerView } from '@/features/recycler/components/recycler-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Verifikasi manifest kiriman tekstil masuk oleh administrator platform.',
};

export default function AdminRecyclerPage() {
  return (
    <div className="space-y-6">
      <RecyclerView />
    </div>
  );
}
