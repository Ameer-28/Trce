'use client';

import * as React from 'react';
import { ArrowRight, Loader2, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface GoogleNameModalProps {
  isOpen: boolean;
  initialName: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (displayName: string) => void;
}

/**
 * Dialog pengisian nama tampilan sebelum melanjutkan autentikasi Google OAuth
 * agar akun baru tidak otomatis tersimpan sebagai "Pengguna".
 */
export function GoogleNameModal({
  isOpen,
  initialName,
  isSubmitting,
  onClose,
  onConfirm,
}: GoogleNameModalProps) {
  const [nameInput, setNameInput] = React.useState(initialName);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    setNameInput(initialName);
    setError(null);
    requestAnimationFrame(() => inputRef.current?.focus());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, initialName, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed.length < 2) {
      setError('Nama tampilan minimal 2 karakter.');
      return;
    }
    if (trimmed.length > 50) {
      setError('Nama tampilan maksimal 50 karakter.');
      return;
    }
    setError(null);
    onConfirm(trimmed);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-name-modal-title"
      data-testid="google-name-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        className="w-full max-w-md rounded-3xl trce-glass p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#0F766E]/20">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center shrink-0">
              <User className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="google-name-modal-title" className="text-base font-black text-[#061716]">
                Isi Nama Profil Anda
              </h2>
              <p className="text-xs text-[#3D5451]">Sebelum melanjutkan masuk dengan akun Google</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup dialog nama Google"
            className="rounded-xl p-1.5 text-[#3D5451] hover:text-[#061716] hover:bg-white/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="google-display-name" className="block text-xs font-bold text-[#061716]">
              Nama Tampilan <span className="text-red-700">*</span>
            </label>
            <Input
              ref={inputRef}
              id="google-display-name"
              type="text"
              autoComplete="name"
              placeholder="Contoh: Rina Maharani"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              disabled={isSubmitting}
              maxLength={50}
              required
            />
            <p className="text-[11px] text-[#3D5451] leading-relaxed">
              Nama ini akan dipakai di profil Anda dan bisa diubah kapan saja di menu{' '}
              <strong>Profil &amp; Keamanan</strong>.
            </p>
            {error && (
              <p role="alert" className="text-xs text-red-700 font-medium">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              disabled={isSubmitting}
              className="gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider px-5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Menghubungkan...</span>
                </>
              ) : (
                <>
                  <span>Lanjutkan ke Google</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
