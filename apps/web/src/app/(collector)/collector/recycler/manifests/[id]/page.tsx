import type { Metadata } from 'next';
import { BackLink } from '@/components/common/back-link';
import { RecyclerManifestView } from '@/features/recycler/components/recycler-manifest-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Dokumen ketertelusuran manifest bale tekstil masuk untuk petugas titik kumpul.',
};

export default async function CollectorRecyclerManifestPage({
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
