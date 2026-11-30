import * as React from 'react';
import type { Metadata } from 'next';
import { RoleGuard } from '@/components/layout/role-guard';
import { ConsumerShell } from '@/components/layout/consumer-shell';

export const metadata: Metadata = {
  title: 'Trce',
};

export default function ConsumerAppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedArea="consumer">
      <ConsumerShell>{children}</ConsumerShell>
    </RoleGuard>
  );
}
