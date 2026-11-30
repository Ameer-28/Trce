import type { Metadata } from 'next';
import { BackLink } from '@/components/common/back-link';
import { RecyclerManifestView } from '@/features/recycler/components/recycler-manifest-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Rincian manifest bale tekstil masuk di panel administrator Trce.',
};

export default async function AdminRecyclerManifestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="space-y-6">
      <BackLink className="mb-0" />
      <RecyclerManifestView batchId={id} />
    </div>
  );
}
