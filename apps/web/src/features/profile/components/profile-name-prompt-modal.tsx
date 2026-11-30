'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, Loader2, ShieldAlert, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { createClient } from '@/lib/supabase/client';
import type { UserProfile } from '@/lib/use-me';

interface ProfileNamePromptModalProps {
  user: UserProfile | null | undefined;
  profileHref: string;
}

/**
 * Dialog onboarding otomatis bila akun Google OAuth atau pengguna baru masih memiliki
 * nama bawaan "Pengguna" agar segera melengkapi nama tampilannya.
 */
export function ProfileNamePromptModal({ user, profileHref }: ProfileNamePromptModalProps) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    if (!user) {
      setIsOpen(false);
      return;
    }

    const isDefaultPlaceholder = user.display_name.trim().toLowerCase() === 'pengguna';
    const hasCompleteFlag =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('complete_profile') === '1';
    const dismissed =
      typeof window !== 'undefined' &&
      window.sessionStorage.getItem(`trce_name_prompt_dismissed_${user.id}`) === '1';

    if ((isDefaultPlaceholder || hasCompleteFlag) && !dismissed) {
      setName(isDefaultPlaceholder ? '' : user.display_name);
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  }, [user]);

  if (!isOpen || !user) return null;

  const handleDismiss = () => {
    try {
      window.sessionStorage.setItem(`trce_name_prompt_dismissed_${user.id}`, '1');
    } catch {
      // Ignore storage failures
    }
    setIsOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Nama tampilan minimal 2 karakter.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await apiClient<{ data: UserProfile }>('/v1/me', {
        method: 'PATCH',
        body: JSON.stringify({ display_name: trimmed }),
      });

      try {
        const supabase = createClient();
        await supabase.auth.updateUser({ data: { display_name: trimmed } });
      } catch {
        // Non-blocking metadata sync
      }

      if (res?.data) {
        queryClient.setQueryData(['me', null], res.data);
      }
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      toast.success('Nama profil berhasil disimpan.');
      setIsOpen(false);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal menyimpan nama profil.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-name-title"
      data-testid="complete-profile-name-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md rounded-3xl trce-glass p-6 shadow-2xl space-y-4">
        <div className="flex items-start gap-3 pb-3 border-b border-[#0F766E]/20">
          <div className="h-10 w-10 rounded-xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center shrink-0">
            <User className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="onboarding-name-title" className="text-lg font-black text-[#061716]">
              Lengkapi Nama Profil Anda
            </h2>
            <p className="text-xs text-[#3D5451] mt-0.5 leading-relaxed">
              Nama akun Anda saat ini masih &ldquo;Pengguna&rdquo;. Isi nama panggilan atau nama
              lengkap Anda.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="onboarding-display-name"
              className="block text-xs font-bold text-[#061716]"
            >
              Nama Tampilan <span className="text-red-700">*</span>
            </label>
            <Input
              id="onboarding-display-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSaving}
              placeholder="Contoh: Rina Maharani"
              maxLength={50}
              required
            />
            {error && (
              <p role="alert" className="text-xs text-red-700 font-medium">
                {error}
              </p>
            )}
          </div>

          <div className="rounded-2xl trce-glass-subtle p-3 flex items-start gap-2 text-[11px] text-[#3D5451]">
            <ShieldAlert className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Ingin menambahkan kata sandi juga? Anda bisa mengaturnya kapan saja di{' '}
              <Link
                href={profileHref}
                onClick={() => setIsOpen(false)}
                className="font-bold text-[#0F766E] underline underline-offset-2"
              >
                Profil &amp; Keamanan
              </Link>
              .
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSaving}
              onClick={handleDismiss}
              className="rounded-xl"
            >
              Nanti Saja
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider px-5"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Simpan Nama</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
