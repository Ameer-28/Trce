import type { Metadata } from 'next';
import { ExplorePageContent } from '@/features/listings/components/explore-page-content';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Pemantauan katalog pakaian beredar di dalam panel administrator Trce.',
};

export default function AdminExplorePage() {
  return <ExplorePageContent />;
}
