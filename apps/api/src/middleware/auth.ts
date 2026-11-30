import type { MiddlewareHandler } from 'hono';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env } from '../env.js';
import { AppError } from '../lib/errors.js';
import { profileRepository, type ProfileRow } from '../repositories/profile-repository.js';

let JWKS: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJWKS() {
  if (!JWKS) {
    JWKS = createRemoteJWKSet(new URL(env.SUPABASE_JWKS_URL));
  }
  return JWKS;
}

export interface AuthUser {
  id: string;
  email?: string;
  profile: ProfileRow;
}

declare module 'hono' {
  interface ContextVariableMap {
    user: AuthUser;
  }
}

export type TokenVerifier = (token: string) => Promise<{ sub?: string; email?: string }>;

export interface AuthMiddlewareOptions {
  verifyToken?: TokenVerifier;
  findProfile?: (id: string) => Promise<ProfileRow | null>;
}

export const defaultVerifyToken: TokenVerifier = async (token: string) => {
  try {
    const verified = await jwtVerify(token, getJWKS(), {
      issuer: env.SUPABASE_JWT_ISSUER,
      audience: 'authenticated',
    });
    return verified.payload as { sub?: string; email?: string };
  } catch {
    throw new AppError(
      'UNAUTHORIZED',
      401,
      'Token autentikasi tidak valid atau telah kedaluwarsa.',
    );
  }
};

export function createAuthMiddleware(options: AuthMiddlewareOptions = {}): MiddlewareHandler {
  const verifyToken = options.verifyToken ?? defaultVerifyToken;
  const findProfile = options.findProfile ?? ((id: string) => profileRepository.findById(id));

  return async (c, next) => {
    const authHeader = c.req.header('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(
        'UNAUTHORIZED',
        401,
        'Autentikasi diperlukan. Header Authorization tidak ditemukan.',
      );
    }

    const token = authHeader.substring(7).trim();

    let payload: { sub?: string; email?: string };
    try {
      payload = await verifyToken(token);
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        'UNAUTHORIZED',
        401,
        'Token autentikasi tidak valid atau telah kedaluwarsa.',
      );
    }

    if (!payload.sub) {
      throw new AppError('UNAUTHORIZED', 401, 'Payload token tidak valid.');
    }

    // Read role authoritatively from DB (never trust claims from client)
    const profile = await findProfile(payload.sub);
    if (!profile) {
      throw new AppError('UNAUTHORIZED', 401, 'Profil pengguna tidak ditemukan.');
    }

    c.set('user', {
      id: payload.sub,
      email: payload.email,
      profile,
    });

    await next();
  };
}

export const authMiddleware: MiddlewareHandler = createAuthMiddleware();
