import { env } from '@/lib/env';
import { hasSupabaseAuthCookie } from '@/lib/supabase/has-auth-cookie';

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details?: unknown;

  constructor(message: string, code: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const url = `${env.NEXT_PUBLIC_API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  // If token is provided directly, use it. Otherwise, on browser with an auth cookie, lazily load Supabase.
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (typeof window !== 'undefined' && hasSupabaseAuthCookie()) {
    try {
      const { createClient: createBrowserClient } = await import('@/lib/supabase/client');
      const supabase = createBrowserClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers.set('Authorization', `Bearer ${session.access_token}`);
      }
    } catch {
      // Unauthenticated, proceed without bearer
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorData: ApiErrorResponse | undefined;
    try {
      errorData = (await response.json()) as ApiErrorResponse;
    } catch {
      // not JSON
    }

    const message =
      errorData?.error?.message || `Permintaan API gagal dengan status ${response.status}`;
    const code = errorData?.error?.code || 'API_REQUEST_FAILED';

    throw new ApiClientError(message, code, response.status, errorData?.error?.details);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

export interface DownloadBlobOptions extends RequestInit {
  maxRetries?: number;
  retryDelayMs?: number;
}

export async function downloadBlob(
  endpoint: string,
  options: DownloadBlobOptions = {},
  token?: string,
): Promise<Blob> {
  const url = `${env.NEXT_PUBLIC_API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = new Headers(options.headers);

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (typeof window !== 'undefined' && hasSupabaseAuthCookie()) {
    try {
      const { createClient: createBrowserClient } = await import('@/lib/supabase/client');
      const supabase = createBrowserClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers.set('Authorization', `Bearer ${session.access_token}`);
      }
    } catch {
      // Unauthenticated, proceed without bearer
    }
  }

  const method = (options.method || 'GET').toUpperCase();
  const maxRetries = method === 'GET' ? (options.maxRetries ?? 2) : 0;
  const retryDelayMs = options.retryDelayMs ?? 200;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        let errorData: ApiErrorResponse | undefined;
        try {
          errorData = (await response.json()) as ApiErrorResponse;
        } catch {
          // not JSON
        }

        const message =
          errorData?.error?.message ||
          `Permintaan unduh API gagal dengan status ${response.status}`;
        const code = errorData?.error?.code || 'API_DOWNLOAD_FAILED';

        if (method === 'GET' && response.status >= 500 && attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
          continue;
        }

        throw new ApiClientError(message, code, response.status, errorData?.error?.details);
      }

      return await response.blob();
    } catch (err) {
      lastError = err;
      if (err instanceof ApiClientError) {
        throw err;
      }
      if (method === 'GET' && attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
        continue;
      }
      break;
    }
  }

  if (lastError instanceof ApiClientError) {
    throw lastError;
  }
  const errorMsg =
    lastError instanceof Error ? lastError.message : 'Koneksi jaringan gagal saat mengunduh file.';
  throw new ApiClientError(errorMsg, 'NETWORK_ERROR', 0, lastError);
}
