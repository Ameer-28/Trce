import type { Metadata } from 'next';
import { BatchManifestView } from '@/features/collector/components/batch-manifest-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Dokumen resmi manifest dan ketertelusuran batch pakaian di titik kumpul.',
};

export default async function BatchManifestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <BatchManifestView batchId={id} />;
}
