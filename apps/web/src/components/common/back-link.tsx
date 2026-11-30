'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Undo2 } from 'lucide-react';
import { getParent } from '@/lib/navigation';
import { useDensity } from '@/components/layout/density-context';
import {
  describeRouteTarget,
  getBreadcrumbs,
  getPreviousVisitedRoute,
  NAV_STACK_EVENT,
} from '@/lib/breadcrumbs';

export interface BackLinkProps {
  /** Override opsional jika halaman ingin mendefinisikan tujuan kembali spesifik. */
  href?: string;
  /** Override label opsional untuk aksesibilitas tombol Kembali (tanpa prefix "Kembali ke "). */
  label?: string;
  /** Nama kategori pakaian (mis. Atasan/Bawahan) untuk breadcrumb paspor digital. */
  categoryLabel?: string;
  /** Slug kategori pakaian untuk tautan filter katalog pada breadcrumb. */
  categorySlug?: string;
  /** Label segmen terakhir breadcrumb jika berbeda dari default rute. */
  leafLabel?: string;
  /** Sembunyikan jalur breadcrumb jika diperlukan. */
  hideBreadcrumbs?: boolean;
  className?: string;
}

const EMPTY_SEARCH = '';

function subscribeToNavigationContext(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.addEventListener(NAV_STACK_EVENT, onStoreChange);
  window.addEventListener('popstate', onStoreChange);
  window.addEventListener('storage', onStoreChange);
  return () => {
    window.removeEventListener(NAV_STACK_EVENT, onStoreChange);
    window.removeEventListener('popstate', onStoreChange);
    window.removeEventListener('storage', onStoreChange);
  };
}

/**
 * Bilah navigasi "Kembali" + breadcrumb ala Adidas ("↩ Kembali  Beranda / Bagian / Lokasi").
 * - Tombol Kembali mengarah ke tampilan sebelumnya di sesi pengguna (atau induk logis saat kunjungan langsung).
 * - Target sentuh min 44px (48px pada density collector/coarse touch).
 */
export function BackLink({
  href,
  label,
  categoryLabel,
  categorySlug,
  leafLabel,
  hideBreadcrumbs = false,
  className = '',
}: BackLinkProps) {
  const pathname = usePathname() || '';
  const density = useDensity();

  // Baca query & riwayat secara sinkron di klien tanpa hydration mismatch via useSyncExternalStore
  const searchParamsString = React.useSyncExternalStore(
    subscribeToNavigationContext,
    () => (typeof window !== 'undefined' ? window.location.search : EMPTY_SEARCH),
    () => EMPTY_SEARCH,
  );

  const previousHref = React.useSyncExternalStore(
    subscribeToNavigationContext,
    () => {
      if (typeof window === 'undefined' || !pathname) return null;
      const fromParam = new URLSearchParams(window.location.search).get('from');
      return getPreviousVisitedRoute(pathname, fromParam);
    },
    () => null,
  );

  const parentInfo = getParent(pathname);
  const resolvedHref = href || previousHref || parentInfo?.parent;
  const resolvedLabel =
    label ||
    (href ? describeRouteTarget(href) : null) ||
    (previousHref ? describeRouteTarget(previousHref) : null) ||
    parentInfo?.label;

  // Jika berada di root route dan tidak ada override href, sembunyikan BackLink
  if (!resolvedHref || !resolvedLabel) {
    return null;
  }

  const breadcrumbs = hideBreadcrumbs
    ? []
    : getBreadcrumbs(pathname, {
        searchParamsString,
        previousHref,
        categoryLabel,
        categorySlug,
        leafLabel,
      });

  const isCoarse = density === 'comfortable';
  const minHeightClass = isCoarse ? 'min-h-[48px]' : 'min-h-[44px]';

  return (
    <div
      className={`mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] sm:text-sm leading-snug ${className}`}
    >
      <Link
        href={resolvedHref}
        data-testid="back-link"
        className={`inline-flex items-center gap-2 rounded-xl font-bold text-[#061716] hover:text-[#3D5451] px-2 -ml-2 py-1 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${minHeightClass}`}
        aria-label={`Kembali ke ${resolvedLabel}`}
      >
        <Undo2 className="h-4 w-4 shrink-0 text-[#061716]" aria-hidden="true" />
        <span className="underline underline-offset-4 decoration-[#061716]">Kembali</span>
        <span className="sr-only">{` ke ${resolvedLabel}`}</span>
      </Link>

      {breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] sm:text-sm">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <li
                  key={`${crumb.label}-${idx}`}
                  className="inline-flex items-center gap-2 min-w-0"
                >
                  {idx > 0 && (
                    <span className="text-[#0F766E] select-none" aria-hidden="true">
                      /
                    </span>
                  )}
                  {!isLast && crumb.href ? (
                    <Link
                      href={crumb.href}
                      className={`inline-flex items-center font-medium text-[#3D5451] hover:text-[#061716] underline underline-offset-4 decoration-[#0F766E] hover:decoration-[#061716] px-1 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-lg ${minHeightClass}`}
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={isLast ? 'page' : undefined}
                      className="font-bold uppercase tracking-wide text-[#061716] truncate max-w-[240px] sm:max-w-none"
                    >
                      {crumb.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
    </div>
  );
}
