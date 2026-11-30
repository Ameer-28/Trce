'use client';

import * as React from 'react';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FloatingField } from './floating-field';

export interface LoginErrorAlertProps {
  errorRef: React.RefObject<HTMLDivElement | null>;
  message: string;
  isPasswordMismatch?: boolean;
  onOpenReset: () => void;
}

/**
 * Pesan error manusiawi yang muncul di atas input (tetap terlihat di atas keyboard mobile).
 */
export function LoginErrorAlert({
  errorRef,
  message,
  isPasswordMismatch,
  onOpenReset,
}: LoginErrorAlertProps) {
  return (
    <div
      ref={errorRef}
      id="login-error-alert"
      role="alert"
      aria-live="assertive"
      className="rounded-2xl bg-red-50/95 border border-red-300 px-3.5 py-2.5 text-xs sm:text-sm text-red-900 leading-snug"
    >
      {isPasswordMismatch ? (
        <p>
          Password-nya belum cocok. Coba lagi atau{' '}
          <button
            type="button"
            onClick={onOpenReset}
            className="font-bold underline underline-offset-2 text-red-950 hover:text-[#0F766E] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-xs cursor-pointer"
          >
            reset lewat email
          </button>
          .
        </p>
      ) : (
        <p>{message}</p>
      )}
    </div>
  );
}

export interface ResetPasswordPanelProps {
  email: string;
  onEmailChange: (value: string) => void;
  onSendReset: (e: React.FormEvent) => void;
  onBackToLogin: () => void;
  isSending: boolean;
  sentMessage: string | null;
}

/**
 * Panel ringkas reset kata sandi lewat email yang muncul saat tautan di pesan error diklik.
 */
export function ResetPasswordPanel({
  email,
  onEmailChange,
  onSendReset,
  onBackToLogin,
  isSending,
  sentMessage,
}: ResetPasswordPanelProps) {
  return (
    <div data-testid="reset-password-panel" className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-black text-[#061716] uppercase">Reset Lewat Email</h2>
        <p className="text-xs sm:text-sm text-[#3D5451]">
          Kami akan mengirim tautan atur ulang kata sandi ke alamat email akun Anda.
        </p>
      </div>

      {sentMessage ? (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 text-xs sm:text-sm text-emerald-950 flex items-start gap-2.5"
        >
          <MailCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{sentMessage}</span>
        </div>
      ) : (
        <form onSubmit={onSendReset} className="space-y-3">
          <FloatingField
            id="reset-email"
            label="Alamat Email Akun"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={onEmailChange}
          />
          <Button
            type="submit"
            disabled={isSending}
            className="w-full h-12 rounded-2xl bg-[#0F766E] hover:bg-[#0B5B55] text-white text-xs font-bold uppercase tracking-widest"
          >
            {isSending ? 'Mengirim tautan...' : 'Kirim Tautan Reset'}
          </Button>
        </form>
      )}

      <button
        type="button"
        onClick={onBackToLogin}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Kembali ke form masuk</span>
      </button>
    </div>
  );
}
