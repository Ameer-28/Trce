import type { Metadata } from 'next';
import { DropPointsExplorer } from '@/features/drop-points/components/drop-points-explorer';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Peta jaringan bank sampah dan titik kumpul sirkular untuk petugas titik kumpul.',
};

export default function CollectorDropPointsPage() {
  return (
    <div className="space-y-6">
      <DropPointsExplorer />
    </div>
  );
}
