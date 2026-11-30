import type { Metadata } from 'next';
import { BrandDashboardView } from '@/features/brands/components/brand-dashboard-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Pantau dan kelola mitra merek sirkular dari panel administrator.',
};

export default function AdminBrandsPage() {
  return (
    <div className="space-y-6">
      <BrandDashboardView isAdminMode />
    </div>
  );
}
