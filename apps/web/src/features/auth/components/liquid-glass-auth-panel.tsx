'use client';

import * as React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  User,
} from 'lucide-react';
import type { LoginErrorState, SubmitPhase } from './login-form-panel';
import { LoginErrorAlert } from './login-reset-panel';
import { LoginShortcutSection } from './login-shortcuts';
import {
  buildSignInLensMap,
  useLiquidGlassPanelLens,
  useSpringModeDrop,
} from './use-liquid-glass-spring';

export type AuthMode = 'login' | 'register';

function RollLabel({ text }: { text: string }) {
  return (
    <span key={text} className="lgs__roll" aria-hidden="true">
      {text.split('').map((ch, idx) => (
        <span key={`${text}-${idx}`} style={{ '--i': idx } as React.CSSProperties}>
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </span>
  );
}

export interface LiquidGlassAuthPanelProps {
  mode: AuthMode;
  onModeChange: (nextMode: AuthMode) => void;
  displayName: string;
  onDisplayNameChange: (val: string) => void;
  email: string;
  onEmailChange: (val: string) => void;
  password: string;
  onPasswordChange: (val: string) => void;
  rememberMe: boolean;
  onRememberChange: (checked: boolean) => void;
  submitPhase: SubmitPhase;
  errorState: LoginErrorState | null;
  shakeNonce: number;
  squishNonce: number;
  registerDone: boolean;
  onBackToLoginFromDone: () => void;
  passwordInputRef: React.RefObject<HTMLInputElement | null>;
  onSubmit: (e: React.FormEvent) => void;
  onGoogleClick: () => void;
  onBiometricClick: () => void;
  isGoogleLoading: boolean;
  isBiometricLoading: boolean;
  onSendResetEmail: (email: string) => Promise<string>;
}

/**
 * Panel Liquid Glass Auth (refractive edge displacement, dynamic pointer rim sheen,
 * spring pill switch Masuk / Daftar, and rolling CTA text) fixed on the right side.
 */
export function LiquidGlassAuthPanel(props: LiquidGlassAuthPanelProps) {
  const {
    mode,
    onModeChange,
    displayName,
    onDisplayNameChange,
    email,
    onEmailChange,
    password,
    onPasswordChange,
    rememberMe,
    onRememberChange,
    submitPhase,
    errorState,
    shakeNonce,
    squishNonce,
    registerDone,
    onBackToLoginFromDone,
    passwordInputRef,
    onSubmit,
    onGoogleClick,
    onBiometricClick,
    isGoogleLoading,
    isBiometricLoading,
    onSendResetEmail,
  } = props;

  const uid = React.useId().replace(/:/g, '');
  const panelRef = React.useRef<HTMLDivElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const dropRef = React.useRef<HTMLSpanElement>(null);
  const optsRef = React.useRef<(HTMLButtonElement | null)[]>([]);
  const errorAlertRef = React.useRef<HTMLDivElement>(null);

  const [showPassword, setShowPassword] = React.useState(false);
  const [isShaking, setIsShaking] = React.useState(false);
  const [isResetMode, setIsResetMode] = React.useState(false);
  const [resetEmail, setResetEmail] = React.useState(email);
  const [isSendingReset, setIsSendingReset] = React.useState(false);
  const [resetSentMessage, setResetSentMessage] = React.useState<string | null>(null);

  const { box, refract } = useLiquidGlassPanelLens(panelRef);
  const { aim } = useSpringModeDrop(
    trackRef,
    dropRef,
    optsRef,
    mode === 'login' ? 0 : 1,
    'full',
    `${submitPhase}-${isResetMode}-${registerDone}`,
  );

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

  const handlePickMode = (nextMode: AuthMode) => {
    setIsResetMode(false);
    aim(nextMode === 'login' ? 0 : 1);
    onModeChange(nextMode);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = panelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
  };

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
  const lensActive = refract && box.w > 0;
  const submitLabel =
    submitPhase === 'loading'
      ? mode === 'login'
        ? 'Memproses...'
        : 'Mendaftarkan...'
      : submitPhase === 'success'
        ? mode === 'login'
          ? 'Berhasil masuk'
          : 'Akun dibuat'
        : mode === 'login'
          ? 'Masuk'
          : 'Daftar';

  return (
    <div
      ref={panelRef}
      className="lgs__panel"
      data-auth-mode={mode}
      data-squish={squishNonce ? (squishNonce % 2 ? 'a' : 'b') : undefined}
      onPointerMove={handlePointerMove}
      style={
        lensActive
          ? { backdropFilter: `url(#${uid}-lens) blur(2px) saturate(1.6) brightness(1.04)` }
          : undefined
      }
    >
      {lensActive && (
        <svg width="0" height="0" className="lgs__defs" aria-hidden="true">
          <filter
            id={`${uid}-lens`}
            x="0"
            y="0"
            width={box.w}
            height={box.h}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={buildSignInLensMap(box.w, box.h)}
              x="0"
              y="0"
              width={box.w}
              height={box.h}
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale="-56"
              xChannelSelector="R"
              yChannelSelector="B"
            />
          </filter>
        </svg>
      )}
      <span className="lgs__rim" aria-hidden="true" />

      {registerDone ? (
        <div className="lgs__done" role="status">
          <span className="lgs__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M3.5 7.5h17v10h-17zM3.5 7.5l8.5 6 8.5-6" pathLength={1} />
            </svg>
          </span>
          <h2 className="lgs__title">Pendaftaran Berhasil</h2>
          <p className="lgs__sub">
            Tautan konfirmasi telah dikirim ke <strong>{email}</strong>. Silakan periksa kotak masuk
            email Anda sebelum masuk.
          </p>
          <button type="button" className="lgs__ghost" onClick={onBackToLoginFromDone}>
            Menuju Halaman Masuk
          </button>
        </div>
      ) : isResetMode ? (
        <div data-testid="reset-password-panel" className="space-y-4">
          <div className="space-y-1">
            <h2 className="lgs__title">Reset Lewat Email</h2>
            <p className="lgs__sub">
              Kami akan mengirim tautan atur ulang kata sandi ke alamat email akun Anda.
            </p>
          </div>
          {resetSentMessage ? (
            <div
              role="status"
              className="rounded-2xl bg-emerald-50/90 border border-emerald-300 p-4 text-xs sm:text-sm text-emerald-950 flex items-start gap-2.5"
            >
              <MailCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{resetSentMessage}</span>
            </div>
          ) : (
            <form onSubmit={handleResetSubmit} className="lgs__form">
              <div className="lgs__field">
                <label htmlFor="reset-email" className="lgs__label">
                  Alamat Email Akun
                </label>
                <div className="lgs__input-wrap">
                  <Mail className="h-4 w-4 lgs__input-icon" aria-hidden="true" />
                  <input
                    id="reset-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="lgs__input lgs__input--with-icon"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={isSendingReset}
                className="lgs__submit"
                aria-label="Kirim Tautan Reset"
              >
                <RollLabel text={isSendingReset ? 'Mengirim...' : 'Kirim Tautan Reset'} />
              </button>
            </form>
          )}
          <button
            type="button"
            onClick={() => setIsResetMode(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#061716] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke form masuk</span>
          </button>
        </div>
      ) : (
        <>
          <p className="lgs__brand hidden sm:flex">
            <span aria-hidden="true" className="lgs__logo" />
            Trce
          </p>
          <h2 className="lgs__title">{mode === 'login' ? 'Masuk ke Akun' : 'Buat Akun Baru'}</h2>
          <p className="lgs__sub hidden sm:block">
            {mode === 'login'
              ? 'Lanjutkan pengelolaan Kartu Pakaian dan paspor digital Anda.'
              : 'Mulai catat komposisi serat dan sirkularitas pakaian Anda.'}
          </p>

          <div
            ref={trackRef}
            className="lgs__modes"
            role="radiogroup"
            aria-label="Pilih mode autentikasi"
          >
            <span ref={dropRef} className="lgs__drop" aria-hidden="true" />
            {(['login', 'register'] as const).map((option, idx) => (
              <button
                key={option}
                ref={(el) => {
                  optsRef.current[idx] = el;
                }}
                type="button"
                role="radio"
                aria-checked={mode === option}
                tabIndex={mode === option ? 0 : -1}
                className="lgs__mode"
                onClick={() => handlePickMode(option)}
                onKeyDown={(e) => {
                  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
                  e.preventDefault();
                  const next = option === 'login' ? 'register' : 'login';
                  handlePickMode(next);
                  optsRef.current[next === 'login' ? 0 : 1]?.focus();
                }}
              >
                {option === 'login' ? 'Masuk' : 'Daftar'}
              </button>
            ))}
          </div>

          {errorState && (
            <div className="mb-3">
              <LoginErrorAlert
                errorRef={errorAlertRef}
                message={errorState.message}
                isPasswordMismatch={errorState.isPasswordMismatch}
                onOpenReset={handleOpenReset}
              />
            </div>
          )}

          <form
            onSubmit={onSubmit}
            className={`lgs__form ${isShaking ? 'trce-animate-shake' : ''}`}
          >
            <div className="lgs__more" data-open={mode === 'register' || undefined}>
              <div>
                <div className="lgs__field">
                  <label htmlFor="displayName" className="lgs__label">
                    Nama Tampilan
                  </label>
                  <div className="lgs__input-wrap">
                    <User className="h-4 w-4 lgs__input-icon" aria-hidden="true" />
                    <input
                      id="displayName"
                      type="text"
                      autoComplete="name"
                      required={mode === 'register'}
                      disabled={mode !== 'register' || isBusy}
                      tabIndex={mode === 'register' ? 0 : -1}
                      value={displayName}
                      onChange={(e) => onDisplayNameChange(e.target.value)}
                      placeholder="Nama lengkap Anda"
                      className="lgs__input lgs__input--with-icon"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="lgs__field">
              <label htmlFor="email" className="lgs__label">
                Alamat Email
              </label>
              <div className="lgs__input-wrap">
                <Mail className="h-4 w-4 lgs__input-icon" aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  disabled={isBusy}
                  value={email}
                  onChange={(e) => onEmailChange(e.target.value)}
                  placeholder="nama@email.com"
                  className="lgs__input lgs__input--with-icon"
                />
              </div>
            </div>

            <div className="lgs__field">
              <div className="lgs__label-row">
                <label htmlFor="password" className="lgs__label">
                  {mode === 'login' ? 'Kata Sandi' : 'Kata Sandi (min. 8 karakter)'}
                </label>
                {mode === 'login' && (
                  <button type="button" onClick={handleOpenReset} className="lgs__link">
                    Lupa kata sandi?
                  </button>
                )}
              </div>
              <div className="lgs__input-wrap">
                <Lock className="h-4 w-4 lgs__input-icon" aria-hidden="true" />
                <input
                  id="password"
                  ref={passwordInputRef}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  disabled={isBusy}
                  aria-invalid={errorState?.isPasswordMismatch || undefined}
                  aria-describedby={errorState ? 'login-error-alert' : undefined}
                  value={password}
                  onChange={(e) => onPasswordChange(e.target.value)}
                  className="lgs__input lgs__input--with-icon lgs__input--with-action"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  className="lgs__input-action"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'login' && (
              <label
                htmlFor="remember"
                className="inline-flex items-center gap-2 text-xs font-medium text-[#3D5451] select-none cursor-pointer"
              >
                <input
                  id="remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => onRememberChange(e.target.checked)}
                  className="h-4 w-4 rounded-sm accent-[#0F766E] cursor-pointer"
                />
                <span>Ingat saya</span>
              </label>
            )}

            <button
              type="submit"
              disabled={isBusy}
              data-submit-phase={submitPhase}
              aria-label={submitLabel}
              className="lgs__submit"
            >
              {submitPhase === 'loading' && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {submitPhase === 'success' && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              <RollLabel text={submitLabel} />
            </button>
          </form>

          <div className="mt-2.5 pt-2 border-t border-[#0F766E]/15 [&_p]:hidden">
            <LoginShortcutSection
              onGoogleClick={onGoogleClick}
              onBiometricClick={mode === 'login' ? onBiometricClick : undefined}
              isBusy={isBusy}
              isGoogleLoading={isGoogleLoading}
              isBiometricLoading={isBiometricLoading}
              dividerLabel={mode === 'login' ? 'Atau masuk cepat' : 'Atau daftar cepat'}
              googleLabel={mode === 'login' ? 'Lanjut dengan Google' : 'Daftar dengan Google'}
              showMobileGoogleFallback={mode === 'register'}
            />
          </div>
        </>
      )}
    </div>
  );
}
