import type { Metadata } from 'next';
import { RolePortalShell } from '@/components/layout/role-portal-shell';
import { ExplorePageContent } from '@/features/listings/components/explore-page-content';

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Katalog pakaian layak pakai dari komunitas Trce yang terbuka untuk ditukarkan atau disumbangkan lengkap dengan paspor serat digital.',
};

export default function ExplorePage() {
  return (
    <RolePortalShell variant="light">
      <ExplorePageContent />
    </RolePortalShell>
  );
}
