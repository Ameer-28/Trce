import * as React from 'react';
import type { Metadata } from 'next';
import { ProfileSettingsView } from '@/features/profile/components/profile-settings-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Kelola profil petugas titik kumpul dan kata sandi akun Trce Anda.',
};

export default function CollectorProfilePage() {
  return <ProfileSettingsView />;
}
