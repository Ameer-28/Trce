import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { env } from '@/lib/env';

function isSafeRedirectPath(target: string | null): target is string {
  return Boolean(
    target &&
    target.startsWith('/') &&
    !target.startsWith('//') &&
    !target.includes('://') &&
    !target.includes('\\'),
  );
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const rawRedirect = searchParams.get('redirect');
  const redirectPath = isSafeRedirectPath(rawRedirect) ? rawRedirect : '/wardrobe';
  const requestedGoogleName = searchParams.get('google_name')?.trim() || '';

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session) {
      const authUser = data.user;
      const metaDisplayName =
        (typeof authUser?.user_metadata?.display_name === 'string' &&
          authUser.user_metadata.display_name.trim()) ||
        (typeof authUser?.user_metadata?.full_name === 'string' &&
          authUser.user_metadata.full_name.trim()) ||
        (typeof authUser?.user_metadata?.name === 'string' && authUser.user_metadata.name.trim()) ||
        '';

      const chosenName = requestedGoogleName.length >= 2 ? requestedGoogleName : metaDisplayName;

      if (chosenName.length >= 2) {
        try {
          await supabase.auth.updateUser({
            data: { display_name: chosenName.slice(0, 50) },
          });
        } catch {
          // Non-fatal: continue persisting via API
        }

        try {
          await fetch(`${env.NEXT_PUBLIC_API_URL}/v1/me`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${data.session.access_token}`,
            },
            body: JSON.stringify({ display_name: chosenName.slice(0, 50) }),
          });
        } catch {
          // Fallback onboarding modal in shell will prompt user if profile still shows 'Pengguna'
        }
      }

      const forwardedHost = request.headers.get('x-forwarded-host');
      const isLocalhost = origin.includes('localhost') || origin.includes('127.0.0.1');
      const finalOrigin = isLocalhost
        ? origin
        : forwardedHost
          ? `https://${forwardedHost}`
          : origin;

      const destUrl = new URL(redirectPath, finalOrigin);
      if (chosenName.length < 2) {
        destUrl.searchParams.set('complete_profile', '1');
      }

      return NextResponse.redirect(destUrl.toString());
    }
  }

  // Jika terjadi kesalahan pertukaran token kode OAuth, kembalikan ke /login dengan parameter error
  return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
}
