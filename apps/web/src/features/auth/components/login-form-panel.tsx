'use client';

import * as React from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { FloatingField } from './floating-field';
import { LoginShortcutSection, SubmitButtonContent } from './login-shortcuts';
import { LoginErrorAlert, ResetPasswordPanel } from './login-reset-panel';

export type SubmitPhase = 'idle' | 'loading' | 'success';

export interface LoginErrorState {
  message: string;
  isPasswordMismatch?: boolean;
}

export interface LoginFormPanelProps {
  email: string;
  password: string;
  rememberMe: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberChange: (checked: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
  submitPhase: SubmitPhase;
  errorState: LoginErrorState | null;
  shakeNonce: number;
  passwordInputRef: React.RefObject<HTMLInputElement | null>;
  onGoogleSignIn: () => void;
  onBiometricSignIn: () => void;
  isGoogleLoading: boolean;
  isBiometricLoading: boolean;
  onSendResetEmail: (email: string) => Promise<string>;
  mainRef?: React.RefObject<HTMLElement | null>;
  cardRef?: React.RefObject<HTMLDivElement | null>;
  onRegisterClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Panel kanan form Login yang ramah, minim friksi, dengan label mengambang,
 * pesan error manusiawi di atas keyboard mobile, goyangan halus, dan status tombol bertahap.
 */
export function LoginFormPanel({
  email,
  password,
  rememberMe,
  onEmailChange,
  onPasswordChange,
  onRememberChange,
  onSubmit,
  submitPhase,
  errorState,
  shakeNonce,
  passwordInputRef,
  onGoogleSignIn,
  onBiometricSignIn,
  isGoogleLoading,
  isBiometricLoading,
  onSendResetEmail,
  mainRef,
  cardRef,
  onRegisterClick,
}: LoginFormPanelProps) {
  const [showPassword, setShowPassword] = React.useState(false);
  const [isShaking, setIsShaking] = React.useState(false);
  const [isResetMode, setIsResetMode] = React.useState(false);
  const [resetEmail, setResetEmail] = React.useState(email);
  const [isSendingReset, setIsSendingReset] = React.useState(false);
  const [resetSentMessage, setResetSentMessage] = React.useState<string | null>(null);
  const errorAlertRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (shakeNonce === 0) return;
    setIsShaking(true);
    const timer = window.setTimeout(() => setIsShaking(false), 450);
    return () => window.clearTimeout(timer);
  }, [shakeNonce]);

  React.useEffect(() => {
    if (errorState && errorAlertRef.current) {
      errorAlertRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [errorState]);

  const handleOpenReset = () => {
    setResetEmail(email);
    setResetSentMessage(null);
    setIsResetMode(true);
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingReset(true);
    try {
      const msg = await onSendResetEmail(resetEmail.trim());
      setResetSentMessage(msg);
    } finally {
      setIsSendingReset(false);
    }
  };

  const isBusy = submitPhase !== 'idle' || isGoogleLoading || isBiometricLoading;

  return (
    <main
      id="main-content"
      ref={mainRef}
      className="relative z-10 order-2 md:order-2 flex-1 flex items-start md:items-center justify-center px-4 py-4 sm:px-8 sm:py-8 md:p-10 lg:p-14"
    >
      <div ref={cardRef} className="w-full max-w-md trce-glass rounded-3xl p-5 sm:p-8 space-y-4">
        {isResetMode ? (
          <ResetPasswordPanel
            email={resetEmail}
            onEmailChange={setResetEmail}
            onSendReset={handleResetSubmit}
            onBackToLogin={() => setIsResetMode(false)}
            isSending={isSendingReset}
            sentMessage={resetSentMessage}
          />
        ) : (
          <>
            {errorState && (
              <LoginErrorAlert
                errorRef={errorAlertRef}
                message={errorState.message}
                isPasswordMismatch={errorState.isPasswordMismatch}
                onOpenReset={handleOpenReset}
              />
            )}

            <form
              onSubmit={onSubmit}
              className={`space-y-3.5 ${isShaking ? 'trce-animate-shake' : ''}`}
            >
              <FloatingField
                id="email"
                label="Alamat Email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={isBusy}
                value={email}
                onChange={onEmailChange}
                startIcon={<Mail className="h-4 w-4" />}
              />

              <FloatingField
                id="password"
                inputRef={passwordInputRef}
                label="Kata Sandi"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                disabled={isBusy}
                value={password}
                onChange={onPasswordChange}
                hasError={Boolean(errorState?.isPasswordMismatch)}
                describedById={errorState ? 'login-error-alert' : undefined}
                startIcon={<Lock className="h-4 w-4" />}
                endAdornment={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showPassword}
                    className="h-11 w-11 inline-flex items-center justify-center rounded-xl text-[#3D5451] hover:text-[#061716] hover:bg-[#0F766E]/10 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label
                  htmlFor="remember"
                  className="inline-flex items-center gap-2 text-xs text-[#3D5451] select-none cursor-pointer"
                >
                  <input
                    id="remember"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => onRememberChange(e.target.checked)}
                    className="h-4 w-4 rounded-md border-[#0F766E]/50 text-[#0F766E] focus-visible:ring-[#0F766E] cursor-pointer"
                  />
                  <span>Ingat saya</span>
                </label>

                <button
                  type="button"
                  onClick={handleOpenReset}
                  className="text-xs font-bold text-[#0F766E] hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-xs cursor-pointer"
                >
                  Lupa kata sandi?
                </button>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                data-submit-phase={submitPhase}
                className={`w-full h-12 rounded-2xl text-white font-bold px-6 text-xs tracking-widest uppercase transition-all focus-visible:ring-2 focus-visible:ring-[#0F766E] focus:outline-hidden disabled:opacity-90 cursor-pointer flex items-center justify-center gap-2 ${
                  submitPhase === 'success'
                    ? 'bg-emerald-700 shadow-md shadow-emerald-700/20'
                    : 'bg-[#0F766E] hover:bg-[#0B5B55]'
                }`}
              >
                <SubmitButtonContent phase={submitPhase} />
              </button>
            </form>

            <LoginShortcutSection
              onGoogleClick={onGoogleSignIn}
              onBiometricClick={onBiometricSignIn}
              isBusy={isBusy}
              isGoogleLoading={isGoogleLoading}
              isBiometricLoading={isBiometricLoading}
              onFooterLinkClick={onRegisterClick}
            />
          </>
        )}
      </div>
    </main>
  );
}
