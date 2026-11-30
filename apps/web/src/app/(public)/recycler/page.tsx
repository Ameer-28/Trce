import type { Metadata } from 'next';
import { RoleGuard } from '@/components/layout/role-guard';
import { RolePortalShell } from '@/components/layout/role-portal-shell';
import { BackLink } from '@/components/common/back-link';
import { RecyclerView } from '@/features/recycler/components/recycler-view';

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Verifikasi manifest kiriman tekstil masuk, komposisi serat murni tanpa kontaminan, dan asal titik kumpul untuk industri daur ulang.',
};

export default function RecyclerPage() {
  return (
    <RoleGuard allowedArea="collector">
      <RolePortalShell variant="light">
        <div className="space-y-6">
          <BackLink className="mb-0" />
          <RecyclerView />
        </div>
      </RolePortalShell>
    </RoleGuard>
  );
}
