import type { Metadata } from 'next';
import { RolePortalShell } from '@/components/layout/role-portal-shell';
import { BackLink } from '@/components/common/back-link';
import { DropPointsExplorer } from '@/features/drop-points/components/drop-points-explorer';

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Temukan lokasi bank sampah, drop box tekstil, dan mitra daur ulang pakaian terdekat di kota Anda.',
};

export default function DropPointsPage() {
  return (
    <RolePortalShell variant="light">
      <div className="space-y-6">
        <BackLink className="mb-0" />
        <DropPointsExplorer />
      </div>
    </RolePortalShell>
  );
}
