import * as React from 'react';
import type { Metadata } from 'next';
import { ProfileSettingsView } from '@/features/profile/components/profile-settings-view';

export const metadata: Metadata = {
  title: 'Trce',
  description: 'Kelola nama tampilan, kota domisili, dan keamanan kata sandi akun Trce Anda.',
};

export default function ConsumerProfilePage() {
  return <ProfileSettingsView />;
}
