import type { Metadata } from 'next';
import { RolePortalShell } from '@/components/layout/role-portal-shell';
import { BackLink } from '@/components/common/back-link';
import { BrandDashboardView } from '@/features/brands/components/brand-dashboard-view';

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Dasbor sirkularitas merek fesyen: Digital Product Passport, tingkat pengembalian (take-back rate), kemurnian bahan, dan simulasi desain ramah daur ulang.',
};

export default function BrandsPage() {
  return (
    <RolePortalShell variant="light">
      <div className="space-y-6">
        <BackLink className="mb-0" />
        <BrandDashboardView />
      </div>
    </RolePortalShell>
  );
}
