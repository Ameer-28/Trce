'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

export interface SiteHeaderSearchProps {
  isDark: boolean;
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

const PREFIXED_PUBLIC_CODE_PATTERN = /^TR-([0-9A-Z]{8})$/;
const SHORTHAND_PUBLIC_CODE_PATTERN = /^(?=.*\d)(?=.*[A-Z])[0-9A-Z]{8}$/;

/**
 * Menentukan rute tujuan dari input pencarian navbar:
 * - Kode paspor TR-XXXXXXXX (atau singkatan 8 karakter alfanumerik bercampur angka) -> /g/TR-...
 * - Kata kunci umum (termasuk kata 8 huruf seperti "cardigan") -> /explore?q=...
 */
export function resolveNavbarSearchTarget(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return '/explore';
  }

  const normalized = trimmed.toUpperCase();
  const prefixed = PREFIXED_PUBLIC_CODE_PATTERN.exec(normalized);
  if (prefixed) {
    return `/g/${encodeURIComponent(`TR-${prefixed[1]}`)}`;
  }

  const shorthand = SHORTHAND_PUBLIC_CODE_PATTERN.exec(normalized);
  if (shorthand) {
    return `/g/${encodeURIComponent(`TR-${normalized}`)}`;
  }

  return `/explore?q=${encodeURIComponent(trimmed)}`;
}

/**
 * Input pencarian navbar untuk melacak paspor TR-... maupun mencari katalog pakaian /explore.
 */
export function SiteHeaderSearch({
  isDark,
  variant = 'desktop',
  onNavigate,
}: SiteHeaderSearchProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlQuery = params.get('q');
    if (urlQuery) {
      setQuery(urlQuery);
    }
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const target = resolveNavbarSearchTarget(query);
    router.push(target);
    onNavigate?.();
  };

  const isMobile = variant === 'mobile';
  const inputId = isMobile ? 'mobile-header-search-input' : 'header-search-input';
  const placeholder = isMobile
    ? 'Ketik nama pakaian atau kode TR-...'
    : 'Telusuri pakaian / TR-...';

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label={
        isMobile ? 'Telusuri katalog pakaian seluler' : 'Telusuri pakaian atau lacak paspor'
      }
      className={`${
        isMobile ? 'flex w-full' : 'hidden lg:flex w-60 xl:w-72'
      } items-center rounded-2xl border transition-colors backdrop-blur-md ${
        isDark
          ? 'bg-white/10 border-white/20 text-white focus-within:border-[#0F766E]/35'
          : 'bg-white/70 border-[#0F766E]/30 text-[#061716] focus-within:bg-white/95 focus-within:border-[#061716]'
      }`}
    >
      <label htmlFor={inputId} className="sr-only">
        Telusuri pakaian atau kode paspor TR
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-transparent px-3.5 ${
          isMobile ? 'py-2.5 text-sm' : 'py-2 text-[13px]'
        } font-medium focus:outline-hidden ${
          isDark
            ? 'placeholder:text-white/65 text-white'
            : 'placeholder:text-[#4D6662] text-[#061716]'
        }`}
      />
      <button
        type="submit"
        aria-label="Telusuri pakaian atau paspor"
        className={`px-3 ${isMobile ? 'py-2.5' : 'py-2'} transition-colors cursor-pointer ${
          isDark ? 'text-white/80 hover:text-[#FF7A4D]' : 'text-[#3D5451] hover:text-[#061716]'
        }`}
      >
        <Search className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
      </button>
    </form>
  );
}
