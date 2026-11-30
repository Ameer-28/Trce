'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import type { UserRole } from '@trce/shared';
import { createClient } from '@/lib/supabase/client';
import { getSafeRedirect } from '@/lib/roles';
import { useMe, type UserProfile } from '@/lib/use-me';
import { clearUserState, performSignOut } from '@/lib/use-session';
import { apiClient } from '@/lib/api-client';
import { SkipLink } from '@/components/layout/skip-link';
import { AuthAuthenticatedView } from './auth-authenticated-view';
import { GoogleNameModal } from './google-name-modal';
import { LoginBrandPanel } from './login-brand-panel';
import { LiquidGlassAuthPanel, type AuthMode } from './liquid-glass-auth-panel';
import type { LoginErrorState, SubmitPhase } from './login-form-panel';

export interface LiquidGlassAuthViewProps {
  initialMode: AuthMode;
}

export function formatSupabaseAuthError(message: string | undefined, fallback: string): string {
  const normalized = (message ?? '').toLowerCase();
  if (normalized.includes('rate limit')) {
    return 'Terlalu banyak permintaan email dalam waktu singkat. Silakan tunggu beberapa menit lalu coba lagi, atau gunakan tombol Google.';
  }
  if (normalized.includes('already registered') || normalized.includes('already been registered')) {
    return 'Alamat email ini sudah terdaftar. Silakan pindah ke tab Masuk.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Email Anda belum dikonfirmasi. Silakan periksa kotak masuk atau folder spam.';
  }
  if (normalized.includes('signups not allowed') || normalized.includes('signup is disabled')) {
    return 'Pendaftaran akun baru sedang dinonaktifkan sementara.';
  }
  return message || fallback;
}

/**
 * Full-screen Liquid Glass authentication view keeping the interactive Login / Register
 * card anchored on the right side of the split desktop layout.
 */
export function LiquidGlassAuthView({ initialMode }: LiquidGlassAuthViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isLoading: isMeLoading } = useMe();

  const [mode, setMode] = React.useState<AuthMode>(initialMode);
  const [rawTarget, setRawTarget] = React.useState<string | null>(null);
  const [displayName, setDisplayName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [rememberMe, setRememberMe] = React.useState(true);
  const [submitPhase, setSubmitPhase] = React.useState<SubmitPhase>('idle');
  const [isGoogleLoading, setIsGoogleLoading] = React.useState(false);
  const [isGooglePromptOpen, setIsGooglePromptOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [errorState, setErrorState] = React.useState<LoginErrorState | null>(null);
  const [shakeNonce, setShakeNonce] = React.useState(0);
  const [squishNonce, setSquishNonce] = React.useState(0);
  const [registerDone, setRegisterDone] = React.useState(false);
  const [isMorphing, setIsMorphing] = React.useState(false);

  const passwordInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRawTarget(params.get('next') || params.get('redirect'));
    if (params.get('error') === 'oauth_failed') {
      setErrorState({
        message: 'Autentikasi dengan Google dibatalkan atau gagal. Silakan coba lagi.',
      });
    }
  }, []);

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorState(null);
    setRegisterDone(false);
    setSubmitPhase('idle');
    if (typeof window !== 'undefined') {
      const targetPath = nextMode === 'register' ? '/register' : '/login';
      const query = window.location.search;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', `${targetPath}${query}`);
      }
    }
  };

  const triggerFeedback = (msg: string, isMismatch = false) => {
    setErrorState({ message: msg, isPasswordMismatch: isMismatch });
    setShakeNonce((prev) => prev + 1);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([45, 35, 45]);
    }
    if (isMismatch) {
      requestAnimationFrame(() => {
        passwordInputRef.current?.focus();
        passwordInputRef.current?.select();
      });
    }
  };

  const handleLoginSubmit = async () => {
    setSubmitPhase('loading');
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setSubmitPhase('idle');
        const normalized = (error.message ?? '').toLowerCase();
        if (normalized.includes('email not confirmed') || normalized.includes('rate limit')) {
          triggerFeedback(
            formatSupabaseAuthError(error.message, 'Gagal masuk. Silakan coba lagi.'),
            false,
          );
        } else {
          triggerFeedback('Password-nya belum cocok.', true);
        }
        return;
      }

      let fetchedProfile: UserProfile | null = null;
      let userRole: UserRole =
        (data.user?.user_metadata?.role as UserRole) ||
        (data.user?.app_metadata?.role as UserRole) ||
        'consumer';
      try {
        const token = data.session?.access_token;
        if (token) {
          const res = await apiClient<{ data: UserProfile }>('/v1/me', {}, token);
          if (res?.data) {
            fetchedProfile = res.data;
            if (res.data.role) userRole = res.data.role;
          }
        }
      } catch {
        // Fallback to metadata role when profile pre-fetch fails.
      }

      setSubmitPhase('success');
      setSquishNonce((prev) => prev + 1);
      const destination = getSafeRedirect(userRole, rawTarget);
      clearUserState(queryClient);

      const fallbackUser = data.user;
      const profileToCache: UserProfile | null =
        fetchedProfile ??
        (fallbackUser
          ? {
              id: fallbackUser.id,
              email: fallbackUser.email || email,
              role: userRole,
              display_name:
                (fallbackUser.user_metadata?.display_name as string | undefined) ||
                fallbackUser.email?.split('@')[0] ||
                'Pengguna',
              city: (fallbackUser.user_metadata?.city as string | undefined) || null,
              operator_drop_point_name:
                (fallbackUser.user_metadata?.operator_drop_point_name as string | undefined) ||
                (userRole === 'collector' ? 'Bank Sampah Induk Berkah Hijau' : null),
              created_at: fallbackUser.created_at,
              updated_at: fallbackUser.updated_at || fallbackUser.created_at,
            }
          : null);
      if (profileToCache) {
        queryClient.setQueryData(['me', null], profileToCache);
      }

      if (userRole === 'consumer') {
        const isDesktop = window.innerWidth >= 768;
        sessionStorage.setItem('trce-login-transition', isDesktop ? 'desktop' : 'mobile');
        setIsMorphing(true);
        await new Promise((r) => window.setTimeout(r, 320));
      }

      router.push(destination);
    } catch {
      setSubmitPhase('idle');
      setErrorState({
        message: 'Terjadi gangguan saat menghubungkan ke server. Silakan coba lagi.',
      });
    }
  };

  const handleRegisterSubmit = async () => {
    if (displayName.trim().length < 2) {
      triggerFeedback('Nama tampilan minimal 2 karakter.');
      return;
    }
    if (password.length < 8) {
      triggerFeedback('Kata sandi minimal 8 karakter.');
      return;
    }

    setSubmitPhase('loading');
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName.trim() } },
      });
      if (error) {
        setSubmitPhase('idle');
        triggerFeedback(
          formatSupabaseAuthError(error.message, 'Pendaftaran gagal. Silakan coba kembali.'),
        );
        return;
      }

      setSubmitPhase('success');
      setSquishNonce((prev) => prev + 1);
      if (data.session) {
        clearUserState(queryClient);
        await queryClient.invalidateQueries({ queryKey: ['me'] });
        router.push('/wardrobe');
      } else {
        setRegisterDone(true);
      }
    } catch {
      setSubmitPhase('idle');
      triggerFeedback('Terjadi gangguan saat menghubungkan ke server. Silakan coba lagi.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorState(null);
    if (mode === 'login') {
      await handleLoginSubmit();
    } else {
      await handleRegisterSubmit();
    }
  };

  const startGoogleOAuth = async (customDisplayName?: string) => {
    setErrorState(null);
    setIsGoogleLoading(true);
    try {
      const supabase = createClient();
      const callbackParams = new URLSearchParams();
      if (mode === 'register') {
        callbackParams.set('redirect', '/wardrobe');
      } else if (rawTarget) {
        callbackParams.set('redirect', rawTarget);
      }
      if (customDisplayName && customDisplayName.trim().length >= 2) {
        callbackParams.set('google_name', customDisplayName.trim());
      }

      const queryString = callbackParams.toString();
      const redirectTo = queryString
        ? `${window.location.origin}/auth/callback?${queryString}`
        : `${window.location.origin}/auth/callback`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) {
        setErrorState({
          message: formatSupabaseAuthError(error.message, 'Gagal memulai autentikasi dengan Google.'),
        });
        setIsGoogleLoading(false);
        setIsGooglePromptOpen(false);
      }
    } catch {
      setErrorState({ message: 'Terjadi gangguan saat menghubungkan ke Google.' });
      setIsGoogleLoading(false);
      setIsGooglePromptOpen(false);
    }
  };

  const handleGoogleClick = () => {
    setErrorState(null);
    // Pada mode Masuk (/login), langsung lanjut ke Google OAuth tanpa meminta nama lagi.
    // Modal nama hanya muncul pada mode Daftar (/register) untuk pengguna baru.
    if (mode === 'login') {
      void startGoogleOAuth();
      return;
    }
    setIsGooglePromptOpen(true);
  };

  const handleConfirmGoogleOAuth = async (customDisplayName: string) => {
    await startGoogleOAuth(customDisplayName);
  };

  const handleSendResetEmail = async (targetEmail: string): Promise<string> => {
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail);
      if (error) {
        return formatSupabaseAuthError(error.message, 'Gagal mengirim tautan reset kata sandi.');
      }
      return `Tautan atur ulang kata sandi sudah dikirim ke ${targetEmail}.`;
    } catch {
      return 'Terjadi gangguan jaringan saat meminta reset kata sandi.';
    }
  };

  if (user && !isMeLoading && !isMorphing) {
    return (
      <AuthAuthenticatedView
        user={user}
        redirectTarget={mode === 'login' ? rawTarget : null}
        signingOut={signingOut}
        onSignOut={async () => {
          setSigningOut(true);
          await performSignOut(queryClient);
          router.refresh();
          setSigningOut(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen trce-page-bg flex flex-col md:flex-row text-[#061716]">
      <SkipLink />

      <LoginBrandPanel
        isMorphing={isMorphing}
        badgeText={mode === 'login' ? 'Paspor Tekstil Sirkular' : 'Pendaftaran Akun Trce'}
        heading={mode === 'login' ? 'Selamat datang kembali' : 'Buat Akun Trce'}
        subtitle={
          mode === 'login'
            ? 'Masuk untuk mengelola Kartu Pakaian, QR hangtag, dan rute daur ulang Anda.'
            : 'Mulai kelola Kartu Pakaian, QR hangtag, dan riwayat sirkularitas tekstil Anda.'
        }
      />

      <main
        id="main-content"
        className="order-2 md:order-2 relative flex-1 flex items-start md:items-center justify-center px-4 py-2 sm:px-8 sm:py-8 md:p-10 lg:p-14 overflow-hidden"
      >
        <div className="lgs__ambient" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <LiquidGlassAuthPanel
          mode={mode}
          onModeChange={handleModeChange}
          displayName={displayName}
          onDisplayNameChange={setDisplayName}
          email={email}
          onEmailChange={setEmail}
          password={password}
          onPasswordChange={setPassword}
          rememberMe={rememberMe}
          onRememberChange={setRememberMe}
          submitPhase={submitPhase}
          errorState={errorState}
          shakeNonce={shakeNonce}
          squishNonce={squishNonce}
          registerDone={registerDone}
          onBackToLoginFromDone={() => handleModeChange('login')}
          passwordInputRef={passwordInputRef}
          onSubmit={handleSubmit}
          onGoogleClick={handleGoogleClick}
          isGoogleLoading={isGoogleLoading}
          onSendResetEmail={handleSendResetEmail}
        />
      </main>

      <GoogleNameModal
        isOpen={isGooglePromptOpen}
        initialName={displayName}
        isSubmitting={isGoogleLoading}
        onClose={() => setIsGooglePromptOpen(false)}
        onConfirm={(chosenName) => void handleConfirmGoogleOAuth(chosenName)}
      />
    </div>
  );
}
