'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, MapPin, Save, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RoleBadge } from '@/components/common/role-badge';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { createClient } from '@/lib/supabase/client';
import type { UserProfile } from '@/lib/use-me';

interface ProfileInfoCardProps {
  user: UserProfile;
  authProviders: string[];
}

/**
 * Kartu pengaturan informasi profil (nama tampilan & kota) yang menyinkronkan
 * tabel public.profiles lewat API Hono serta metadata auth Supabase.
 */
export function ProfileInfoCard({ user, authProviders }: ProfileInfoCardProps) {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = React.useState(user.display_name);
  const [city, setCity] = React.useState(user.city || '');
  const [error, setError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    setDisplayName(user.display_name);
    setCity(user.city || '');
  }, [user.display_name, user.city]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      setError('Nama tampilan minimal 2 karakter.');
      return;
    }
    if (trimmedName.length > 50) {
      setError('Nama tampilan maksimal 50 karakter.');
      return;
    }

    const trimmedCity = city.trim() || null;
    setIsSaving(true);
    try {
      const res = await apiClient<{ data: UserProfile }>('/v1/me', {
        method: 'PATCH',
        body: JSON.stringify({
          display_name: trimmedName,
          city: trimmedCity,
        }),
      });

      try {
        const supabase = createClient();
        await supabase.auth.updateUser({
          data: {
            display_name: trimmedName,
            city: trimmedCity,
          },
        });
      } catch {
        // Metadata sync failure is non-blocking; DB profile already updated
      }

      if (res?.data) {
        queryClient.setQueryData(['me', null], res.data);
      }
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      toast.success('Profil berhasil diperbarui.');
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Gagal memperbarui profil.';
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const initial = user.display_name?.charAt(0)?.toUpperCase() || 'U';
  const hasGoogle = authProviders.includes('google');
  const hasEmail = authProviders.includes('email');

  return (
    <section
      aria-labelledby="profile-info-heading"
      className="trce-glass rounded-3xl p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#0F766E]/20">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-14 w-14 rounded-2xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center font-black text-xl shrink-0">
            {initial}
          </div>
          <div className="min-w-0">
            <h2
              id="profile-info-heading"
              className="text-lg font-black text-[#061716] tracking-tight truncate"
            >
              {user.display_name}
            </h2>
            <p className="text-xs sm:text-sm text-[#3D5451] truncate">{user.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <RoleBadge role={user.role} size="sm" />
              {hasGoogle && (
                <span className="inline-flex items-center rounded-full trce-glass-subtle px-2.5 py-0.5 text-[11px] font-bold text-[#061716]">
                  Google Terhubung
                </span>
              )}
              {hasEmail && (
                <span className="inline-flex items-center rounded-full trce-glass-subtle px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                  Kata Sandi Aktif
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50/90 border border-red-200 p-3 text-xs sm:text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-bold text-[#061716]"
            >
              Nama Tampilan <span className="text-red-700">*</span>
            </label>
            <div className="relative">
              <User
                className="w-4 h-4 text-[#0F766E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                id="profile-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={isSaving}
                minLength={2}
                maxLength={50}
                required
                placeholder="Nama lengkap atau panggilan"
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-city" className="block text-xs font-bold text-[#061716]">
              Kota Domisili <span className="text-[#3D5451] font-normal">(opsional)</span>
            </label>
            <div className="relative">
              <MapPin
                className="w-4 h-4 text-[#0F766E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                id="profile-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                disabled={isSaving}
                maxLength={100}
                placeholder="Contoh: Jakarta Selatan, Bandung"
                className="pl-10"
              />
            </div>
          </div>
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
                <Save className="w-4 h-4" />
                <span>Simpan Profil</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}
