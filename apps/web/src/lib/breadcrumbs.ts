import { CATEGORY_LABELS, FIBER_CLASS_LABELS, ROUTE_LABELS } from '@trce/shared';
import { getParent, ROOT_ROUTES } from '@/lib/navigation';

export interface BreadcrumbSegment {
  label: string;
  href?: string;
}

export interface BreadcrumbOptions {
  searchParamsString?: string;
  previousHref?: string | null;
  categoryLabel?: string;
  categorySlug?: string;
  leafLabel?: string;
}

export const NAV_STACK_STORAGE_KEY = 'trce:nav_stack_v1';
export const NAV_STACK_EVENT = 'trce:nav-stack-updated';
const MAX_STACK_LENGTH = 20;

const LISTING_TYPE_SHORT_LABELS: Record<string, string> = {
  swap: 'Tukar Pakaian',
  donate: 'Donasi Gratis',
};

/**
 * Memvalidasi bahwa target navigasi adalah path internal relatif `/` yang aman (mencegah open-redirect `//` atau skema eksternal).
 */
export function sanitizeInternalPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) return null;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null;
  // Tolak karakter kontrol ASCII sebelum mengembalikan path relatif
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Mengambil bagian pathname tanpa query/hash dari URL internal.
 */
export function extractPathname(fullPath: string): string {
  const withoutHash = fullPath.split('#')[0] ?? fullPath;
  return withoutHash.split('?')[0] ?? withoutHash;
}

function readNavStack(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(NAV_STACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map((item) => sanitizeInternalPath(item))
      .filter((item): item is string => Boolean(item));
  } catch {
    return [];
  }
}

function writeNavStack(stack: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      NAV_STACK_STORAGE_KEY,
      JSON.stringify(stack.slice(-MAX_STACK_LENGTH)),
    );
    window.dispatchEvent(new CustomEvent(NAV_STACK_EVENT));
  } catch {
    // Abaikan kegagalan storage (mis. private browsing) tanpa mematahkan navigasi
  }
}

/**
 * Mencatat rute yang dikunjungi pada sessionStorage.
 * - Perubahan query di rute yang sama (mis. filter /explore) memperbarui entri puncak agar state filter tetap tersimpan saat kembali.
 * - Kembali ke rute `stack[n - 2]` mem-pop entri teratas agar tombol Kembali tidak berputar balik (loop A <-> B).
 */
export function recordVisitedRoute(pathname: string, search?: string): void {
  const normalizedSearch = search ? (search.startsWith('?') ? search : `?${search}`) : '';
  const fullUrl = sanitizeInternalPath(`${pathname}${normalizedSearch}`);
  if (!fullUrl) return;

  const stack = readNavStack();
  if (stack.length === 0) {
    writeNavStack([fullUrl]);
    return;
  }

  const top = stack[stack.length - 1];
  if (top === fullUrl) return;

  const currentBase = extractPathname(fullUrl);
  const topBase = top ? extractPathname(top) : '';

  if (stack.length >= 2) {
    const secondLast = stack[stack.length - 2];
    if (secondLast && extractPathname(secondLast) === currentBase) {
      const popped = stack.slice(0, -1);
      popped[popped.length - 1] = fullUrl;
      writeNavStack(popped);
      return;
    }
  }

  if (topBase === currentBase) {
    const updated = [...stack];
    updated[updated.length - 1] = fullUrl;
    writeNavStack(updated);
    return;
  }

  writeNavStack([...stack, fullUrl]);
}

/**
 * Mengambil rute sebelumnya yang aman untuk tombol Kembali, memprioritaskan:
 * 1. Parameter query `?from=` yang valid (berguna saat membuka tautan di tab baru)
 * 2. Stack riwayat navigasi di sessionStorage
 * 3. `document.referrer` same-origin bila membuka tab baru tanpa riwayat session
 */
export function getPreviousVisitedRoute(
  currentPathname: string,
  explicitFromParam?: string | null,
): string | null {
  const explicitFrom = sanitizeInternalPath(explicitFromParam);
  if (explicitFrom && extractPathname(explicitFrom) !== currentPathname) {
    return explicitFrom;
  }

  if (typeof window === 'undefined') return null;

  const stack = readNavStack();
  const top = stack[stack.length - 1];
  const secondLast = stack.length >= 2 ? stack[stack.length - 2] : undefined;

  if (top && extractPathname(top) === currentPathname) {
    for (let i = stack.length - 2; i >= 0; i -= 1) {
      const candidate = stack[i];
      if (candidate && extractPathname(candidate) !== currentPathname) {
        return candidate;
      }
    }
  } else if (secondLast && extractPathname(secondLast) === currentPathname) {
    // Pengguna baru saja melangkah mundur ke `secondLast` sebelum tracker mem-pop `top`; langsung kembalikan entri sebelum `secondLast`.
    for (let i = stack.length - 3; i >= 0; i -= 1) {
      const candidate = stack[i];
      if (candidate && extractPathname(candidate) !== currentPathname) {
        return candidate;
      }
    }
    return null;
  } else if (top && extractPathname(top) !== currentPathname) {
    return top;
  }

  try {
    if (document.referrer) {
      const refUrl = new URL(document.referrer);
      if (refUrl.origin === window.location.origin) {
        const refPath = sanitizeInternalPath(`${refUrl.pathname}${refUrl.search}`);
        if (refPath && extractPathname(refPath) !== currentPathname) {
          return refPath;
        }
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Menerjemahkan path internal menjadi label Bahasa Indonesia untuk `aria-label` tombol Kembali.
 */
export function describeRouteTarget(href: string): string {
  const cleanPath = extractPathname(href);
  if (cleanPath === '/') return 'Beranda';
  if (cleanPath === '/explore' || cleanPath.endsWith('/explore')) return 'Tukar & Donasi';
  if (
    cleanPath === '/drop-points' ||
    cleanPath === '/wardrobe/drop-points' ||
    cleanPath === '/collector/drop-points'
  ) {
    return 'Titik Kumpul';
  }
  if (cleanPath === '/brands' || cleanPath === '/admin/brands') return 'Mitra Merek';
  if (
    cleanPath === '/recycler' ||
    cleanPath === '/collector/recycler' ||
    cleanPath === '/admin/recycler'
  ) {
    return 'Portal Mitra Recycler';
  }
  if (
    cleanPath.startsWith('/recycler/manifests/') ||
    cleanPath.startsWith('/collector/recycler/manifests/') ||
    cleanPath.startsWith('/admin/recycler/manifests/')
  ) {
    return 'Manifest Recycler';
  }
  if (cleanPath === '/wardrobe') return 'Lemari Pakaian';
  if (cleanPath === '/wardrobe/new') return 'Tambah Pakaian';
  if (cleanPath === '/wardrobe/listings') return 'Listing Saya';
  if (cleanPath === '/wardrobe/requests') return 'Permintaan Pertukaran';
  if (
    cleanPath === '/wardrobe/profile' ||
    cleanPath === '/collector/profile' ||
    cleanPath === '/admin/profile'
  ) {
    return 'Profil & Keamanan';
  }
  if (/^\/wardrobe\/[^/]+\/end-of-life$/.test(cleanPath)) return 'Akhiri Masa Pakai';
  if (cleanPath === '/collector') return 'Panel Petugas';
  if (cleanPath === '/collector/batches') return 'Daftar Batch';
  if (cleanPath.startsWith('/collector/batches/')) return 'Manifest Batch';
  if (cleanPath === '/admin' || cleanPath === '/admin/drop-points') return 'Panel Admin';
  if (cleanPath === '/admin/users') return 'Manajemen Pengguna';
  if (
    cleanPath.startsWith('/g/') ||
    cleanPath.startsWith('/wardrobe/g/') ||
    cleanPath.startsWith('/collector/g/') ||
    cleanPath.startsWith('/admin/g/')
  ) {
    return 'Paspor Pakaian';
  }
  if (cleanPath === '/login') return 'Halaman Masuk';
  if (cleanPath === '/register') return 'Halaman Daftar';
  return 'Halaman Sebelumnya';
}

interface ExploreBreadcrumbRoot {
  rootLabel: string;
  rootHref: string;
  exploreHref: string;
}

function buildExploreBreadcrumbs(
  searchParamsString?: string,
  root: ExploreBreadcrumbRoot = {
    rootLabel: 'Beranda',
    rootHref: '/',
    exploreHref: '/explore',
  },
): BreadcrumbSegment[] {
  const params = new URLSearchParams(searchParamsString || '');
  const type = params.get('type')?.trim() || '';
  const category = params.get('category')?.trim() || '';
  const fiber = params.get('fiber')?.trim() || '';
  const route = params.get('route')?.trim() || '';
  const city = params.get('city')?.trim() || '';
  const query = params.get('q')?.trim() || '';

  const dynamicSegments: BreadcrumbSegment[] = [];

  if (type && LISTING_TYPE_SHORT_LABELS[type]) {
    dynamicSegments.push({
      label: LISTING_TYPE_SHORT_LABELS[type],
      href: `${root.exploreHref}?type=${encodeURIComponent(type)}`,
    });
  }

  if (category) {
    const categoryNames = category
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((slug) => (CATEGORY_LABELS as Record<string, string>)[slug] ?? slug.toUpperCase());
    const qParams = new URLSearchParams();
    if (type) qParams.set('type', type);
    qParams.set('category', category);
    dynamicSegments.push({
      label: categoryNames.join(', '),
      href: `${root.exploreHref}?${qParams.toString()}`,
    });
  }

  if (fiber) {
    const fiberNames = fiber
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map(
        (slug) => (FIBER_CLASS_LABELS as Record<string, { title: string }>)[slug]?.title ?? slug,
      );
    dynamicSegments.push({ label: fiberNames.join(', ') });
  } else if (route) {
    const routeTitle = (ROUTE_LABELS as Record<string, { title: string }>)[route]?.title ?? route;
    dynamicSegments.push({ label: routeTitle });
  }

  if (city) {
    dynamicSegments.push({ label: city });
  }

  if (query) {
    dynamicSegments.push({ label: `"${query}"` });
  }

  if (dynamicSegments.length === 0) {
    return [{ label: root.rootLabel, href: root.rootHref }, { label: 'Tukar & Donasi' }];
  }

  const finalSegments = dynamicSegments.map((seg, idx) =>
    idx === dynamicSegments.length - 1 ? { label: seg.label } : seg,
  );

  return [
    { label: root.rootLabel, href: root.rootHref },
    { label: 'Tukar & Donasi', href: root.exploreHref },
    ...finalSegments,
  ];
}

/**
 * Menghasilkan daftar segmen breadcrumb terstruktur (`Beranda / Bagian / Lokasi Saat Ini`)
 * secara otomatis untuk setiap rute agar pengguna selalu melihat posisinya.
 */
export function getBreadcrumbs(
  pathname: string,
  options: BreadcrumbOptions = {},
): BreadcrumbSegment[] {
  if (!pathname || ROOT_ROUTES.has(pathname)) {
    return [];
  }

  if (pathname === '/explore') {
    return buildExploreBreadcrumbs(options.searchParamsString);
  }
  if (pathname === '/wardrobe/explore') {
    return buildExploreBreadcrumbs(options.searchParamsString, {
      rootLabel: 'Lemari Pakaian',
      rootHref: '/wardrobe',
      exploreHref: '/wardrobe/explore',
    });
  }
  if (pathname === '/collector/explore') {
    return buildExploreBreadcrumbs(options.searchParamsString, {
      rootLabel: 'Panel Petugas',
      rootHref: '/collector',
      exploreHref: '/collector/explore',
    });
  }
  if (pathname === '/admin/explore') {
    return buildExploreBreadcrumbs(options.searchParamsString, {
      rootLabel: 'Panel Admin',
      rootHref: '/admin/drop-points',
      exploreHref: '/admin/explore',
    });
  }

  if (
    pathname.startsWith('/g/') ||
    pathname.startsWith('/wardrobe/g/') ||
    pathname.startsWith('/collector/g/') ||
    pathname.startsWith('/admin/g/')
  ) {
    const isWardrobe = pathname.startsWith('/wardrobe/g/');
    const isCollector = pathname.startsWith('/collector/g/');
    const isAdmin = pathname.startsWith('/admin/g/');
    const prefix = isWardrobe ? '/wardrobe' : isCollector ? '/collector' : isAdmin ? '/admin' : '';
    const rawCode = pathname.replace(/^\/(wardrobe|collector|admin)?\/?g\//, '');
    const code = decodeURIComponent(rawCode) || 'PASPOR';
    const rootSegment: BreadcrumbSegment = isWardrobe
      ? { label: 'Lemari Pakaian', href: '/wardrobe' }
      : isCollector
        ? { label: 'Panel Petugas', href: '/collector' }
        : isAdmin
          ? { label: 'Panel Admin', href: '/admin/drop-points' }
          : { label: 'Beranda', href: '/' };

    const segments: BreadcrumbSegment[] = [rootSegment];
    const prevBase = options.previousHref ? extractPathname(options.previousHref) : null;

    if (prevBase && prevBase.endsWith('/explore') && options.previousHref) {
      segments.push({ label: 'Tukar & Donasi', href: options.previousHref });
    } else if (!isWardrobe && prevBase?.startsWith('/wardrobe') && options.previousHref) {
      segments.push({ label: 'Lemari Pakaian', href: options.previousHref });
    } else if (!isWardrobe && !isCollector && !isAdmin) {
      segments.push({ label: 'Tukar & Donasi', href: '/explore' });
    } else {
      segments.push({ label: 'Tukar & Donasi', href: `${prefix}/explore` });
    }

    if (options.categoryLabel) {
      segments.push({
        label: options.categoryLabel,
        href: options.categorySlug
          ? `${prefix}/explore?category=${encodeURIComponent(options.categorySlug)}`
          : undefined,
      });
    }

    segments.push({ label: options.leafLabel || code });
    return segments;
  }

  if (pathname === '/drop-points') {
    return [{ label: 'Beranda', href: '/' }, { label: 'Titik Kumpul' }];
  }
  if (pathname === '/wardrobe/drop-points') {
    return [{ label: 'Lemari Pakaian', href: '/wardrobe' }, { label: 'Titik Kumpul' }];
  }
  if (pathname === '/collector/drop-points') {
    return [{ label: 'Panel Petugas', href: '/collector' }, { label: 'Titik Kumpul' }];
  }

  if (pathname === '/brands') {
    return [{ label: 'Beranda', href: '/' }, { label: 'Mitra Merek' }];
  }
  if (pathname === '/admin/brands') {
    return [{ label: 'Panel Admin', href: '/admin/drop-points' }, { label: 'Mitra Merek' }];
  }

  if (pathname === '/recycler') {
    return [{ label: 'Panel Petugas', href: '/collector' }, { label: 'Mitra Recycler' }];
  }
  if (pathname === '/collector/recycler') {
    return [{ label: 'Panel Petugas', href: '/collector' }, { label: 'Mitra Recycler' }];
  }
  if (pathname === '/admin/recycler') {
    return [{ label: 'Panel Admin', href: '/admin/drop-points' }, { label: 'Mitra Recycler' }];
  }

  if (
    pathname.startsWith('/recycler/manifests/') ||
    pathname.startsWith('/collector/recycler/manifests/') ||
    pathname.startsWith('/admin/recycler/manifests/')
  ) {
    const isAdmin = pathname.startsWith('/admin/');
    return isAdmin
      ? [
          { label: 'Panel Admin', href: '/admin/drop-points' },
          { label: 'Mitra Recycler', href: '/admin/recycler' },
          { label: options.leafLabel || 'Manifest Batch' },
        ]
      : [
          { label: 'Panel Petugas', href: '/collector' },
          {
            label: 'Mitra Recycler',
            href: pathname.startsWith('/collector/') ? '/collector/recycler' : '/recycler',
          },
          { label: options.leafLabel || 'Manifest Batch' },
        ];
  }

  if (pathname === '/wardrobe/new') {
    return [{ label: 'Lemari Pakaian', href: '/wardrobe' }, { label: 'Buat Kartu Pakaian' }];
  }

  if (pathname === '/wardrobe/listings') {
    return [{ label: 'Lemari Pakaian', href: '/wardrobe' }, { label: 'Listing Saya' }];
  }

  if (pathname === '/wardrobe/requests') {
    return [{ label: 'Lemari Pakaian', href: '/wardrobe' }, { label: 'Permintaan Pertukaran' }];
  }

  if (/^\/wardrobe\/[^/]+\/end-of-life$/.test(pathname)) {
    return [{ label: 'Lemari Pakaian', href: '/wardrobe' }, { label: 'Akhiri Masa Pakai' }];
  }

  if (pathname === '/collector/batches') {
    return [{ label: 'Panel Petugas', href: '/collector' }, { label: 'Daftar Batch' }];
  }

  if (pathname.startsWith('/collector/batches/')) {
    return [
      { label: 'Panel Petugas', href: '/collector' },
      { label: options.leafLabel || 'Manifest Batch' },
    ];
  }

  if (pathname === '/admin/users') {
    return [{ label: 'Panel Admin', href: '/admin/drop-points' }, { label: 'Manajemen Pengguna' }];
  }

  if (pathname === '/login') {
    return [{ label: 'Beranda', href: '/' }, { label: 'Masuk' }];
  }

  if (pathname === '/register') {
    return [{ label: 'Beranda', href: '/' }, { label: 'Daftar Akun' }];
  }

  const fallback = getParent(pathname);
  if (!fallback) return [];

  if (fallback.parent === '/') {
    return [
      { label: 'Beranda', href: '/' },
      { label: options.leafLabel || describeRouteTarget(pathname) },
    ];
  }

  return [
    { label: 'Beranda', href: '/' },
    { label: fallback.label, href: fallback.parent },
    { label: options.leafLabel || describeRouteTarget(pathname) },
  ];
}
