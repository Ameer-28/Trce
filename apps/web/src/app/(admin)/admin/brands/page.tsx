import type { Metadata } from 'next';
import { BackLink } from '@/components/common/back-link';
import { BrandDashboardView } from '@/features/brands/components/brand-dashboard-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Pantau indeks sirkularitas merek fesyen dari panel administrator.',
};

export default function AdminBrandsPage() {
  return (
    <div className="space-y-6">
      <BackLink className="mb-0" />
      <BrandDashboardView />
    </div>
  );
}
