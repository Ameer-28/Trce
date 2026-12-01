'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserRole } from '@trce/shared';
import { apiClient } from '@/lib/api-client';
import { hasSupabaseAuthCookie } from '@/lib/supabase/has-auth-cookie';

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  display_name: string;
  city?: string | null;
  avatar_url?: string | null;
  operator_drop_point_name?: string | null;
  created_at: string;
  updated_at: string;
}

export const MOCK_USERS: Record<UserRole, UserProfile> = {
  consumer: {
    id: 'usr-mock-consumer-01',
    email: 'consumer@trce.demo',
    display_name: 'Rina (Konsumen)',
    role: 'consumer',
    city: 'Jakarta Selatan',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  collector: {
    id: 'usr-mock-collector-02',
    email: 'collector@trce.demo',
    display_name: 'Pak Dedi (Petugas Titik Kumpul)',
    role: 'collector',
    city: 'Jakarta Selatan',
    operator_drop_point_name: 'Bank Sampah Induk Berkah Hijau',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  admin: {
    id: 'usr-mock-admin-03',
    email: 'admin@trce.demo',
    display_name: 'Siti Admin',
    role: 'admin',
    city: 'Jakarta Pusat',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
};

/**
 * Mendapatkan mock role aktif jika sedang di mode development/test.
 * Mengabaikan mock role secara ketat bila di lingkungan production.
 */
export function getActiveMockRole(): UserRole | null {
  if (typeof window === 'undefined') return null;
  if (process.env.NODE_ENV === 'production') return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const queryMockRole = params.get('mock_role');

    if (queryMockRole === 'clear') {
      window.sessionStorage.removeItem('trce_mock_role');
      return null;
    }

    if (
      queryMockRole === 'consumer' ||
      queryMockRole === 'collector' ||
      queryMockRole === 'admin'
    ) {
      window.sessionStorage.setItem('trce_mock_role', queryMockRole);
      return queryMockRole;
    }

    const stored = window.sessionStorage.getItem('trce_mock_role');
    if (stored === 'consumer' || stored === 'collector' || stored === 'admin') {
      return stored;
    }
  } catch {
    // Abaikan jika storage diblokir
  }

  return null;
}

/**
 * Hook untuk mengambil profil dan peran pengguna yang sedang login (/v1/me).
 * Mendukung mode mock role non-production via ?mock_role=consumer|collector|admin.
 */
export function useMe() {
  const queryClient = useQueryClient();
  const mockRole = getActiveMockRole();

  // Dengarkan perubahan state auth Supabase hanya ketika cookie sesi hadir (menghindari unduhan SDK pada halaman publik tamu)
  React.useEffect(() => {
    if (typeof window === 'undefined' || mockRole) return;
    let mounted = true;
    let unsubscribe = () => {};
    let hasSubscribed = false;

    const attachAuthListener = async () => {
      if (hasSubscribed || !mounted) return;
      hasSubscribed = true;
      try {
        const { createClient: createBrowserClient } = await import('@/lib/supabase/client');
        if (!mounted) return;
        const supabase = createBrowserClient();
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT') {
            queryClient.setQueryData(['me', null], null);
            return;
          }
          // Ignore INITIAL_SESSION so mounting pages on sidebar clicks does not storm-invalidate ['me'].
          if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
            queryClient.invalidateQueries({ queryKey: ['me'] });
          }
        });
        unsubscribe = () => subscription.unsubscribe();
      } catch {
        hasSubscribed = false;
      }
    };

    if (hasSupabaseAuthCookie()) {
      void attachAuthListener();
      return () => {
        mounted = false;
        unsubscribe();
      };
    }

    const handleWindowFocus = () => {
      if (hasSupabaseAuthCookie()) {
        void attachAuthListener();
        void queryClient.invalidateQueries({ queryKey: ['me'] });
      }
    };
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      mounted = false;
      window.removeEventListener('focus', handleWindowFocus);
      unsubscribe();
    };
  }, [mockRole, queryClient]);

  const query = useQuery<UserProfile | null>({
    queryKey: ['me', mockRole],
    queryFn: async () => {
      // 1. Jika mode mock aktif pada dev/test, gunakan profil mock (T-079 / Spec 9)
      if (mockRole) {
        return MOCK_USERS[mockRole];
      }

      if (typeof window === 'undefined' || !hasSupabaseAuthCookie()) {
        return null;
      }

      // 2. Ambil sesi browser aktif secara malas saat cookie auth terdeteksi
      try {
        const { createClient: createBrowserClient } = await import('@/lib/supabase/client');
        const supabase = createBrowserClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          return null;
        }

        // Coba panggil REST API Hono /v1/me dengan token sesi
        try {
          const res = await apiClient<{ data: UserProfile }>('/v1/me', {}, session.access_token);
          if (res?.data) {
            return res.data;
          }
        } catch {
          // Jika API /v1/me sedang lambat merespons, fallback ke data user sesi Supabase
        }

        const user = session.user;
        const metaRole = (user.user_metadata?.role as UserRole) || 'consumer';
        const metaDropPoint =
          user.user_metadata?.operator_drop_point_name ||
          (metaRole === 'collector' ? 'Bank Sampah Induk Berkah Hijau' : null);

        return {
          id: user.id,
          email: user.email || '',
          role: metaRole,
          display_name:
            user.user_metadata?.display_name ||
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email?.split('@')[0] ||
            'Pengguna',
          city: user.user_metadata?.city || null,
          operator_drop_point_name: metaDropPoint,
          created_at: user.created_at,
          updated_at: user.updated_at || user.created_at,
        };
      } catch {
        // Handled: Session lookup or auth client failed; return null (unauthenticated state)
        return null;
      }
    },
    staleTime: 60_000,
    placeholderData: (previousData) => previousData,
    retry: 1,
  });

  return {
    user: query.data ?? null,
    role: query.data?.role ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
