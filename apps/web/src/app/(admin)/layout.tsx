import * as React from 'react';
import type { Metadata } from 'next';
import { RoleGuard } from '@/components/layout/role-guard';
import { AdminShell } from '@/components/layout/admin-shell';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Manajemen master titik kumpul dan peran pengguna platform Trce.',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedArea="admin">
      <AdminShell>{children}</AdminShell>
    </RoleGuard>
  );
}
