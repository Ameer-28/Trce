import type { Metadata } from 'next';
import { ExplorePageContent } from '@/features/listings/components/explore-page-content';

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Katalog pakaian layak pakai komunitas Trce di dalam area konsumen lengkap dengan paspor serat digital.',
};

export default function ConsumerExplorePage() {
  return <ExplorePageContent />;
}
