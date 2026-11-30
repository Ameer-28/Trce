import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import type { UserProfile } from '@/lib/use-me';
import { ProfileInfoCard } from './profile-info-card';
import { ProfilePasswordCard } from './profile-password-card';
import { ProfileNamePromptModal } from './profile-name-prompt-modal';

const MOCK_USER: UserProfile = {
  id: 'usr-google-1',
  email: 'rina@gmail.com',
  role: 'consumer',
  display_name: 'Rina Maharani',
  city: 'Jakarta Selatan',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

describe('Profile & Security Components (SSR)', () => {
  it('renders ProfileInfoCard with editable name, city, and linked Google provider badge', () => {
    const queryClient = new QueryClient();
    const html = renderToString(
      <QueryClientProvider client={queryClient}>
        <ProfileInfoCard user={MOCK_USER} authProviders={['google']} />
      </QueryClientProvider>,
    );

    expect(html).toContain('Rina Maharani');
    expect(html).toContain('Jakarta Selatan');
    expect(html).toContain('Google Terhubung');
    expect(html).toContain('Simpan Profil');
    expect(html).not.toContain('Kata Sandi Aktif');
  });

  it('renders initial password setup form for Google users without password', () => {
    const html = renderToString(
      <ProfilePasswordCard
        email="rina@gmail.com"
        hasPassword={false}
        onPasswordUpdated={vi.fn()}
      />,
    );

    expect(html).toContain('Tambahkan Kata Sandi Akun');
    expect(html).toContain('Tambahkan Kata Sandi');
    expect(html).not.toContain('Kata Sandi Saat Ini');
  });

  it('renders change password form with current password check when password already exists', () => {
    const html = renderToString(
      <ProfilePasswordCard email="rina@trce.demo" hasPassword={true} onPasswordUpdated={vi.fn()} />,
    );

    expect(html).toContain('Ubah Kata Sandi');
    expect(html).toContain('Kata Sandi Saat Ini');
    expect(html).toContain('Simpan Kata Sandi Baru');
  });

  it('renders ProfileNamePromptModal cleanly without throwing when display_name is Pengguna', () => {
    const queryClient = new QueryClient();
    const html = renderToString(
      <QueryClientProvider client={queryClient}>
        <ProfileNamePromptModal
          user={{ ...MOCK_USER, display_name: 'Pengguna' }}
          profileHref="/wardrobe/profile"
        />
      </QueryClientProvider>,
    );

    expect(html).toBe('');
  });
});
