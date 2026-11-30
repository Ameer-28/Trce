import type { Metadata } from 'next';
import { BackLink } from '@/components/common/back-link';
import { AdminView } from '@/features/admin/components/admin-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Kelola peran pengguna (consumer, collector, admin) pada platform Trce.',
};

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <BackLink />
      <AdminView initialTab="users" />
    </div>
  );
}
