'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, LogOut } from 'lucide-react';
import { BackLink } from '@/components/common/back-link';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';
import { performSignOut } from '@/lib/use-session';
import { useMe } from '@/lib/use-me';
import { ProfileInfoCard } from './profile-info-card';
import { ProfilePasswordCard } from './profile-password-card';

/**
 * Tampilan halaman Profil & Keamanan akun untuk konsumen, petugas, dan admin.
 */
export function ProfileSettingsView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isLoading } = useMe();
  const [authProviders, setAuthProviders] = React.useState<string[]>([]);
  const [providersLoaded, setProvidersLoaded] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await performSignOut(queryClient);
      router.replace('/login');
    } finally {
      setIsSigningOut(false);
    }
  };

  const loadAuthProviders = React.useCallback(async () => {
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const authUser = data.user;
      if (authUser) {
        const set = new Set<string>();
        if (Array.isArray(authUser.app_metadata?.providers)) {
          for (const p of authUser.app_metadata.providers) {
            if (typeof p === 'string') set.add(p);
          }
        }
        if (Array.isArray(authUser.identities)) {
          for (const identity of authUser.identities) {
            if (identity?.provider) set.add(identity.provider);
          }
        }
        setAuthProviders(Array.from(set));
      }
    } catch {
      // Fallback safely when auth client is mocked or unavailable
    } finally {
      setProvidersLoaded(true);
    }
  }, []);

  React.useEffect(() => {
    void loadAuthProviders();
  }, [loadAuthProviders]);

  if (isLoading || !user) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[#3D5451]">
        <Loader2 className="w-8 h-8 animate-spin text-[#0F766E] mb-3" />
        <p className="text-sm font-medium">Memuat data profil akun...</p>
      </div>
    );
  }

  const hasPassword = !providersLoaded
    ? true
    : authProviders.length === 0 || authProviders.includes('email');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="space-y-3 pb-6 border-b border-[#0F766E]/20">
        <BackLink className="mb-0" />
        <div className="text-[11px] font-bold tracking-widest uppercase text-[#3D5451]">
          PENGATURAN AKUN &amp; KEAMANAN
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
          Profil &amp; Keamanan
        </h1>
        <p className="text-sm sm:text-base text-[#3D5451] max-w-2xl leading-relaxed">
          Ubah nama tampilan profil Anda atau tambahkan kata sandi untuk melindungi akun Anda.
        </p>
      </header>

      <ProfileInfoCard user={user} authProviders={authProviders} />
      <ProfilePasswordCard
        email={user.email}
        hasPassword={hasPassword}
        onPasswordUpdated={() => void loadAuthProviders()}
      />

      <section className="trce-glass rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-[#061716]">Sesi Akun</h2>
          <p className="text-xs sm:text-sm text-[#3D5451]">
            Akhiri sesi aktif akun Anda pada perangkat ini.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={isSigningOut}
          onClick={() => void handleSignOut()}
          className="gap-2 rounded-xl border-red-300 text-red-700 hover:bg-red-50/90 hover:text-red-800 shrink-0"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>{isSigningOut ? 'Keluar...' : 'Keluar'}</span>
        </Button>
      </section>
    </div>
  );
}
