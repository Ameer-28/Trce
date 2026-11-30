import { NextResponse } from 'next/server';
import type { UserRole } from '@trce/shared';
import { createClient } from '@/lib/supabase/server';
import { env } from '@/lib/env';
import { getSafeRedirect } from '@/lib/roles';

function isSafeRedirectPath(target: string | null): target is string {
  return Boolean(
    target &&
    target.startsWith('/') &&
    !target.startsWith('//') &&
    !target.includes('://') &&
    !target.includes('\\'),
  );
}

function isPlaceholderDisplayName(name: string | null | undefined): boolean {
  const trimmed = (name ?? '').trim();
  return trimmed.length < 2 || trimmed.toLowerCase() === 'pengguna';
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const rawRedirect = searchParams.get('redirect');
  const requestedGoogleName = searchParams.get('google_name')?.trim() || '';

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session) {
      const authUser = data.user;
      const accessToken = data.session.access_token;

      let existingDisplayName = '';
      let userRole: UserRole = 'consumer';
      try {
        const meRes = await fetch(`${env.NEXT_PUBLIC_API_URL}/v1/me`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        });
        if (meRes.ok) {
          const meJson = (await meRes.json()) as {
            data?: { display_name?: string | null; role?: UserRole };
          };
          existingDisplayName = meJson.data?.display_name?.trim() || '';
          if (meJson.data?.role) {
            userRole = meJson.data.role;
          }
        }
      } catch {
        // Fallback to metadata when profile lookup fails
      }

      const hasExistingRealName = !isPlaceholderDisplayName(existingDisplayName);

      let finalDisplayName = existingDisplayName;
      if (!hasExistingRealName) {
        const metaDisplayName =
          (typeof authUser?.user_metadata?.display_name === 'string' &&
            authUser.user_metadata.display_name.trim()) ||
          (typeof authUser?.user_metadata?.full_name === 'string' &&
            authUser.user_metadata.full_name.trim()) ||
          (typeof authUser?.user_metadata?.name === 'string' &&
            authUser.user_metadata.name.trim()) ||
          '';

        const chosenName =
          requestedGoogleName.length >= 2 ? requestedGoogleName : metaDisplayName;

        if (!isPlaceholderDisplayName(chosenName)) {
          finalDisplayName = chosenName.slice(0, 50);
          try {
            await supabase.auth.updateUser({
              data: { display_name: finalDisplayName },
            });
          } catch {
            // Non-fatal: continue persisting via API
          }

          try {
            await fetch(`${env.NEXT_PUBLIC_API_URL}/v1/me`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${accessToken}`,
              },
              body: JSON.stringify({ display_name: finalDisplayName }),
            });
          } catch {
            // Fallback onboarding modal in shell will prompt user if profile still shows 'Pengguna'
          }
        }
      }

      const forwardedHost = request.headers.get('x-forwarded-host');
      const isLocalhost = origin.includes('localhost') || origin.includes('127.0.0.1');
      const finalOrigin = isLocalhost
        ? origin
        : forwardedHost
          ? `https://${forwardedHost}`
          : origin;

      const safeTarget = isSafeRedirectPath(rawRedirect)
        ? getSafeRedirect(userRole, rawRedirect)
        : getSafeRedirect(userRole, null);

      const destUrl = new URL(safeTarget, finalOrigin);
      if (isPlaceholderDisplayName(finalDisplayName)) {
        destUrl.searchParams.set('complete_profile', '1');
      }

      return NextResponse.redirect(destUrl.toString());
    }
  }

  // Jika terjadi kesalahan pertukaran token kode OAuth, kembalikan ke /login dengan parameter error
  return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
}
