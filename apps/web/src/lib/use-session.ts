'use client';

import * as React from 'react';
import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { hasSupabaseAuthCookie } from '@/lib/supabase/has-auth-cookie';
import { getActiveMockRole, MOCK_USERS } from '@/lib/use-me';
import { NAV_STACK_STORAGE_KEY } from '@/lib/breadcrumbs';

export interface UseSessionResult {
  session: Session | null;
  isLoading: boolean;
  clearSessionState: () => void;
}

/**
 * Membersihkan seluruh state pengguna pada browser:
 * - QueryClient cache (menghapus cache data akun sebelumnya)
 * - SessionStorage mock role (mencegah persistensi mock antar sesi)
 */
export function clearUserState(queryClient?: { clear: () => void }) {
  if (queryClient) {
    queryClient.clear();
  }
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem('trce_mock_role');
      window.sessionStorage.removeItem(NAV_STACK_STORAGE_KEY);
    } catch {
      // Abaikan jika storage terisolasi
    }
  }
}

/**
 * Melakukan sign out Supabase dan membersihkan seluruh state pengguna.
 */
export async function performSignOut(queryClient?: { clear: () => void }) {
  try {
    const { createClient } = await import('@/lib/supabase/client');
    const supabase = createClient();
    await supabase.auth.signOut();
  } catch {
    // Abaikan kegagalan jaringan saat sign out
  } finally {
    // Bersihkan cache client hanya setelah Supabase selesai menghapus cookie/sesi browser
    clearUserState(queryClient);
  }
}

/**
 * Hook reaktif untuk memantau status sesi Supabase aktif.
 * Terhubung langsung dengan onAuthStateChange untuk mendeteksi perubahan multi-tab.
 */
export function useSession(): UseSessionResult {
  const queryClient = useQueryClient();
  const mockRole = getActiveMockRole();
  const [session, setSession] = React.useState<Session | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  React.useEffect(() => {
    let mounted = true;

    // 1. Dukungan mock session pada lingkungan non-production
    if (mockRole) {
      const mockUser = MOCK_USERS[mockRole];
      const syntheticSession: Session = {
        access_token: `mock-token-${mockRole}`,
        refresh_token: `mock-refresh-${mockRole}`,
        expires_in: 3600,
        token_type: 'bearer',
        user: {
          id: mockUser.id,
          app_metadata: {},
          user_metadata: {
            role: mockUser.role,
            display_name: mockUser.display_name,
            operator_drop_point_name: mockUser.operator_drop_point_name,
          },
          aud: 'authenticated',
          created_at: mockUser.created_at,
          email: mockUser.email,
        },
      };
      setSession(syntheticSession);
      setIsLoading(false);
      return;
    }

    // 2. Muat Supabase client secara malas hanya jika cookie auth tersedia
    let unsubscribe = () => {};
    let hasSubscribed = false;

    const attachSupabaseSession = async () => {
      if (hasSubscribed || !mounted) return;
      hasSubscribed = true;
      try {
        const { createClient } = await import('@/lib/supabase/client');
        if (!mounted) return;
        const supabase = createClient();
        const { data } = await supabase.auth.getSession();
        if (mounted) {
          setSession(data.session ?? null);
          setIsLoading(false);
        }

        const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
          if (mounted) {
            setSession(newSession ?? null);
            setIsLoading(false);
          }

          if (event === 'SIGNED_OUT') {
            clearUserState(queryClient);
          }
        });
        unsubscribe = () => listener.subscription.unsubscribe();
      } catch {
        hasSubscribed = false;
        if (mounted) {
          setSession(null);
          setIsLoading(false);
        }
      }
    };

    if (hasSupabaseAuthCookie()) {
      void attachSupabaseSession();
      return () => {
        mounted = false;
        unsubscribe();
      };
    }

    // Tamu anonim tanpa cookie auth: langsung selesai tanpa mengunduh SDK Supabase
    setSession(null);
    setIsLoading(false);

    const handleWindowFocus = () => {
      if (hasSupabaseAuthCookie()) {
        void attachSupabaseSession();
      }
    };
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      mounted = false;
      window.removeEventListener('focus', handleWindowFocus);
      unsubscribe();
    };
  }, [mockRole, queryClient]);

  const clearSessionState = React.useCallback(() => {
    clearUserState(queryClient);
    setSession(null);
  }, [queryClient]);

  return { session, isLoading, clearSessionState };
}
