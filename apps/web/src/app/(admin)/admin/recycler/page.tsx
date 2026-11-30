import type { Metadata } from 'next';
import { BackLink } from '@/components/common/back-link';
import { RecyclerView } from '@/features/recycler/components/recycler-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Verifikasi manifest kiriman tekstil masuk oleh administrator platform.',
};

export default function AdminRecyclerPage() {
  return (
    <div className="space-y-6">
      <BackLink className="mb-0" />
      <RecyclerView />
    </div>
  );
}
