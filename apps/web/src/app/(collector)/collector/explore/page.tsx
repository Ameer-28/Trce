import type { Metadata } from 'next';
import { ExplorePageContent } from '@/features/listings/components/explore-page-content';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Katalog pakaian komunitas untuk ditelusuri dalam portal petugas titik kumpul.',
};

export default function CollectorExplorePage() {
  return <ExplorePageContent />;
}
