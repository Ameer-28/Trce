import type { Metadata } from 'next';
import { PublicPassportPageView } from '@/features/garments/components/public-passport-page-view';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  return {
    title: 'Trce',
    description: `Kartu pakaian digital dan rute akhir masa pakai untuk ${code}.`,
    robots: { index: false, follow: false },
  };
}

export default async function CollectorGarmentPassportPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <PublicPassportPageView code={code} />;
}
