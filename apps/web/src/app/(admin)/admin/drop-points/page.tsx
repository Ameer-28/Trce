import type { Metadata } from 'next';
import { AdminView } from '@/features/admin/components/admin-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Kelola data titik kumpul pakaian, rute yang diterima, dan status operasional.',
};

export default function AdminDropPointsPage() {
  return (
    <div className="space-y-6">
      <AdminView initialTab="drop-points" />
    </div>
  );
}
