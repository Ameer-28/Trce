'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';

interface ProfilePasswordCardProps {
  email: string;
  hasPassword: boolean;
  onPasswordUpdated: () => void;
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  autoComplete: string;
  placeholder: string;
}

function PasswordInputField({
  id,
  label,
  value,
  onChange,
  disabled,
  autoComplete,
  placeholder,
}: PasswordFieldProps) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-bold text-[#061716]">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          required
          className="pr-11"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Sembunyikan ${label}` : `Tampilkan ${label}`}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#3D5451] hover:text-[#061716] hover:bg-[#0F766E]/10 cursor-pointer"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

/**
 * Kartu pengaturan keamanan kata sandi:
 * - Bagi akun Google yang belum punya kata sandi: form "Tambahkan Kata Sandi" langsung.
 * - Bagi akun yang sudah punya kata sandi: form "Ubah Kata Sandi" dengan verifikasi sandi lama.
 */
export function ProfilePasswordCard({
  email,
  hasPassword,
  onPasswordUpdated,
}: ProfilePasswordCardProps) {
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (hasPassword && !currentPassword) {
      setError('Masukkan kata sandi saat ini terlebih dahulu.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createClient();

      if (hasPassword && email) {
        const { error: verifyErr } = await supabase.auth.signInWithPassword({
          email,
          password: currentPassword,
        });
        if (verifyErr) {
          setError('Kata sandi saat ini tidak sesuai.');
          return;
        }
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateErr) {
        setError(updateErr.message || 'Gagal memperbarui kata sandi.');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onPasswordUpdated();
      toast.success(
        hasPassword
          ? 'Kata sandi akun berhasil diperbarui.'
          : 'Kata sandi berhasil ditambahkan. Anda kini dapat masuk dengan email dan kata sandi.',
      );
    } catch {
      setError('Terjadi gangguan saat menyimpan kata sandi. Silakan coba lagi.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="profile-password-heading"
      className="trce-glass rounded-3xl p-6 sm:p-8 space-y-5"
    >
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#0F766E]/20">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="profile-password-heading" className="text-lg font-black text-[#061716]">
              {hasPassword ? 'Ubah Kata Sandi' : 'Tambahkan Kata Sandi Akun'}
            </h2>
            <p className="text-xs sm:text-sm text-[#3D5451] mt-0.5 leading-relaxed">
              {hasPassword
                ? 'Perbarui kata sandi akun Anda secara berkala untuk menjaga keamanan data.'
                : 'Akun Anda saat ini masuk melalui Google dan belum memiliki kata sandi. Tambahkan kata sandi agar akun lebih aman dan dapat masuk lewat email.'}
            </p>
          </div>
        </div>
      </div>

      {!hasPassword && (
        <div className="rounded-2xl trce-glass-tan p-4 flex items-start gap-2.5 text-xs text-[#061716]">
          <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Setelah menambahkan kata sandi, Anda tetap bisa masuk dengan <strong>Google</strong>{' '}
            maupun dengan <strong>email ({email}) + kata sandi</strong>.
          </span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50/90 border border-red-200 p-3 text-xs sm:text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {hasPassword && (
          <PasswordInputField
            id="current-password"
            label="Kata Sandi Saat Ini"
            value={currentPassword}
            onChange={setCurrentPassword}
            disabled={isSaving}
            autoComplete="current-password"
            placeholder="Masukkan kata sandi saat ini"
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <PasswordInputField
            id="new-password"
            label="Kata Sandi Baru (min. 8 karakter)"
            value={newPassword}
            onChange={setNewPassword}
            disabled={isSaving}
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
          />

          <PasswordInputField
            id="confirm-password"
            label="Konfirmasi Kata Sandi Baru"
            value={confirmPassword}
            onChange={setConfirmPassword}
            disabled={isSaving}
            autoComplete="new-password"
            placeholder="Ulangi kata sandi baru"
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            disabled={isSaving}
            className="gap-2 rounded-xl text-xs font-bold uppercase tracking-wider px-5 min-h-[44px]"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                <span>{hasPassword ? 'Simpan Kata Sandi Baru' : 'Tambahkan Kata Sandi'}</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}
