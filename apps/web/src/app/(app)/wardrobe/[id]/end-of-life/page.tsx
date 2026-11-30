import type { Metadata } from 'next';
import { EndOfLifeView } from '@/features/drop-points/components/end-of-life-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Pilih rute akhir masa pakai dan serahkan pakaian ke titik kumpul sirkular.',
};

export default async function EndOfLifePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <EndOfLifeView garmentId={id} />;
}
