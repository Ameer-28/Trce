import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { env } from '@/lib/env';

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isPrivateRoute =
    pathname.startsWith('/wardrobe') ||
    pathname.startsWith('/my-listings') ||
    pathname.startsWith('/requests') ||
    pathname.startsWith('/collector') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/recycler');

  const purpose = request.headers.get('purpose') ?? '';
  const secPurpose = request.headers.get('sec-purpose') ?? '';
  const isPrefetch =
    purpose === 'prefetch' ||
    secPurpose.includes('prefetch') ||
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('x-middleware-prefetch') === '1';

  const hasSupabaseAuthCookie = request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name.startsWith('sb-') &&
        cookie.name.includes('-auth-token') &&
        cookie.value.length > 0,
    );

  // Skip concurrent server-side getUser() calls on Link prefetches so parallel sidebar prefetches
  // never race single-use refresh tokens (which would emit SIGNED_OUT and wipe auth cookies)
  // and never cache /login redirects inside Next.js Router Cache.
  if (isPrefetch) {
    if (!hasSupabaseAuthCookie && isPrivateRoute) {
      return new NextResponse(null, {
        status: 204,
        headers: {
          'x-middleware-cache': 'no-cache',
          'Cache-Control': 'private, no-store, max-age=0',
        },
      });
    }
    return NextResponse.next({
      request: {
        headers: request.headers,
      },
    });
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Skip server-side Supabase roundtrip for anonymous visitors on public pages.
  if (!isPrivateRoute && !hasSupabaseAuthCookie) {
    return response;
  }

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          // proxy.ts only refreshes tokens; never let a concurrent refresh race wipe cookies here.
          const isWipingAllCookies =
            cookiesToSet.length > 0 &&
            cookiesToSet.every(({ value, options }) => !value || options?.maxAge === 0);
          if (isWipingAllCookies) {
            return;
          }

          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(
              name,
              value,
              options as Parameters<typeof response.cookies.set>[2],
            ),
          );
        },
      },
    },
  );

  // Refresh session via getUser (never trust getSession on server)
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (isPrivateRoute && !user) {
    const errorMessage = error?.message?.toLowerCase() ?? '';
    const isTransientOrRefreshRace =
      hasSupabaseAuthCookie &&
      error !== null &&
      (error.name === 'AuthRetryableFetchError' ||
        error.status === 0 ||
        (typeof error.status === 'number' && error.status >= 500) ||
        error.code === 'refresh_token_already_used' ||
        errorMessage.includes('already used') ||
        errorMessage.includes('fetch failed'));

    if (isTransientOrRefreshRace) {
      return response;
    }

    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('redirect', pathname);
    const redirectResponse = NextResponse.redirect(redirectUrl);
    redirectResponse.headers.set('x-middleware-cache', 'no-cache');
    redirectResponse.headers.set('Cache-Control', 'private, no-store, max-age=0');
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
