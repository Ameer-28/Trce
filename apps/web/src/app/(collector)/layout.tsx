import * as React from 'react';
import type { Metadata } from 'next';
import { RoleGuard } from '@/components/layout/role-guard';
import { CollectorShell } from '@/components/layout/collector-shell';

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Penerimaan drop-off pakaian, verifikasi komposisi bahan tekstil, dan manajemen batch.',
};

export default function CollectorLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedArea="collector">
      <CollectorShell>{children}</CollectorShell>
    </RoleGuard>
  );
}
