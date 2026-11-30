'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/use-session';
import { useMe } from '@/lib/use-me';
import { ROLE_HOME } from '@/lib/roles';

/**
 * Mengarahkan pengguna yang sudah masuk dari landing page (/) ke beranda perannya sendiri
 * agar pengguna terautentikasi tidak berada di tampilan landing page publik.
 */
export function LandingRoleRedirect() {
  const router = useRouter();
  const { session, isLoading: isSessionLoading } = useSession();
  const { user, isLoading: isUserLoading } = useMe();

  React.useEffect(() => {
    if (isSessionLoading || isUserLoading) return;
    if ((session || user) && user?.role) {
      router.replace(ROLE_HOME[user.role]);
    }
  }, [isSessionLoading, isUserLoading, session, user, router]);

  return null;
}
