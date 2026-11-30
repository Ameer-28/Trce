import type { Metadata } from 'next';
import { RoleGuard } from '@/components/layout/role-guard';
import { RolePortalShell } from '@/components/layout/role-portal-shell';
import { BackLink } from '@/components/common/back-link';
import { RecyclerManifestView } from '@/features/recycler/components/recycler-manifest-view';

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Dokumen ketertelusuran manifest bale tekstil masuk, rincian fraksi serat, dan lembar verifikasi serah terima.',
};

export default async function RecyclerManifestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <RoleGuard allowedArea="collector">
      <RolePortalShell variant="light">
        <div className="space-y-6">
          <BackLink className="mb-0" />
          <RecyclerManifestView batchId={id} />
        </div>
      </RolePortalShell>
    </RoleGuard>
  );
}
