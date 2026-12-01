const SUPABASE_AUTH_COOKIE_REGEX = /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=[^;]+/;

/**
 * Checks whether the browser currently holds a non-empty Supabase SSR auth cookie.
 * Lets public pages avoid downloading and parsing `@supabase/supabase-js` for anonymous guests.
 */
export function hasSupabaseAuthCookie(): boolean {
  if (typeof document === 'undefined') return false;
  return SUPABASE_AUTH_COOKIE_REGEX.test(document.cookie);
}
