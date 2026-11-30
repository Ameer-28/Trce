import type { UserRole } from '@trce/shared';

export type RoleArea = 'consumer' | 'collector' | 'admin';

export interface NavItem {
  label: string;
  href: string;
  icon?: string;
  badge?: string;
}

/**
 * Halaman beranda utama setelah login untuk masing-masing peran.
 */
export const ROLE_HOME: Record<UserRole, string> = {
  consumer: '/wardrobe',
  collector: '/collector',
  admin: '/admin/drop-points',
};

export const PROFILE_HOME: Record<UserRole, string> = {
  consumer: '/wardrobe/profile',
  collector: '/collector/profile',
  admin: '/admin/profile',
};

/**
 * Navigasi utama yang muncul per peran pengguna.
 */
export const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  consumer: [
    { label: 'Lemari', href: '/wardrobe' },
    { label: 'Listing Saya', href: '/wardrobe/listings' },
    { label: 'Permintaan', href: '/wardrobe/requests' },
    { label: 'Jelajah', href: '/wardrobe/explore' },
    { label: 'Titik Kumpul', href: '/wardrobe/drop-points' },
  ],
  collector: [
    { label: 'Terima Pakaian', href: '/collector' },
    { label: 'Batch', href: '/collector/batches' },
    { label: 'Portal Recycler', href: '/collector/recycler' },
    { label: 'Titik Kumpul', href: '/collector/drop-points' },
  ],
  admin: [
    { label: 'Titik Kumpul', href: '/admin/drop-points' },
    { label: 'Pengguna & Peran', href: '/admin/users' },
    { label: 'Portal Recycler', href: '/admin/recycler' },
    { label: 'Mitra Merek', href: '/admin/brands' },
    { label: 'Jelajah', href: '/admin/explore' },
  ],
};

/**
 * Menentukan apakah peran pengguna diizinkan mengakses area aplikasi tertentu.
 * Aturan akses ketat per peran (tanpa lintas peran):
 * - Role 'consumer' hanya mengakses area konsumen ('consumer').
 * - Role 'collector' hanya mengakses area petugas ('collector').
 * - Role 'admin' hanya mengakses area administrator ('admin').
 */
export function canAccess(role: UserRole | null | undefined, area: RoleArea): boolean {
  if (!role) return false;

  switch (area) {
    case 'consumer':
      return role === 'consumer';
    case 'collector':
      return role === 'collector';
    case 'admin':
      return role === 'admin';
    default:
      return false;
  }
}

/**
 * Memetakan pathname URL ke area peran yang bersangkutan.
 */
export function getAreaFromPath(pathname: string): RoleArea | 'public' {
  if (!pathname || typeof pathname !== 'string') return 'public';

  const cleanPath = pathname.split('?')[0]?.split('#')[0] || '';

  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return 'admin';
  }
  if (
    cleanPath === '/collector' ||
    cleanPath.startsWith('/collector/') ||
    cleanPath === '/recycler' ||
    cleanPath.startsWith('/recycler/')
  ) {
    return 'collector';
  }
  if (
    cleanPath === '/wardrobe' ||
    cleanPath.startsWith('/wardrobe/') ||
    cleanPath === '/my-listings' ||
    cleanPath.startsWith('/my-listings/') ||
    cleanPath === '/requests' ||
    cleanPath.startsWith('/requests/')
  ) {
    return 'consumer';
  }

  return 'public';
}

/**
 * Memeriksa apakah path merupakan path internal yang aman (mencegah open redirect).
 */
export function isSafeInternalPath(path: string | null | undefined): path is string {
  if (!path || typeof path !== 'string') return false;
  // Wajib berawalan satu '/' dan bukan '//' atau memuat skema 'http:', 'https:', dsb.
  return (
    path.startsWith('/') && !path.startsWith('//') && !path.includes('://') && !path.includes('\\')
  );
}

/**
 * Memvalidasi apakah role diizinkan membuka path tertentu.
 */
export function isPathAllowed(
  role: UserRole | null | undefined,
  path: string | null | undefined,
): boolean {
  if (!role || !isSafeInternalPath(path)) return false;
  const area = getAreaFromPath(path);
  if (area === 'public') return true;
  return canAccess(role, area);
}

/**
 * Menghasilkan URL tujuan redirect yang aman setelah login.
 */
export function getSafeRedirect(role: UserRole | null | undefined, target?: string | null): string {
  if (!role) return '/login';
  if (target && isSafeInternalPath(target) && isPathAllowed(role, target)) {
    return target;
  }
  return ROLE_HOME[role];
}

/**
 * Mengecek apakah peran boleh berpindah ke mode petugas.
 */
export function canSwitchToCollector(role: UserRole | null | undefined): boolean {
  return role === 'collector';
}

/**
 * Mengecek apakah peran boleh berpindah ke panel admin.
 */
export function canSwitchToAdmin(role: UserRole | null | undefined): boolean {
  return role === 'admin';
}

export interface PublicNavItem {
  href: string;
  label: string;
}

/**
 * Mengembalikan daftar tautan navigasi publik yang sesuai hak akses peran aktif.
 * Rute /recycler hanya ditampilkan untuk peran collector atau admin.
 */
export function getPublicNavItems(role?: UserRole | null): PublicNavItem[] {
  const items: PublicNavItem[] = [
    { href: '/explore', label: 'Jelajah' },
    { href: '/drop-points', label: 'Titik Kumpul' },
  ];

  if (role === 'collector') {
    items.push({ href: '/recycler', label: 'Recycler' });
  } else if (role === 'admin') {
    items.push({ href: '/admin/recycler', label: 'Recycler' });
  }

  items.push({ href: '/brands', label: 'Mitra Merek' });
  return items;
}

/**
 * Mengembalikan label CTA portal utama sesuai peran aktif.
 */
export function getRolePortalLabel(role?: UserRole | null): string {
  if (role === 'collector') return 'Panel Petugas';
  if (role === 'admin') return 'Panel Admin';
  return 'Buka Lemari';
}

export type ScopedTarget =
  'explore' | 'drop-points' | 'brands' | 'recycler' | 'garment' | 'manifest';

/**
 * Memetakan tautan fitur agar tetap berada di bawah prefiks rute & navbar peran aktif.
 */
export function resolveRoleScopedHref(
  context: { pathname?: string | null; role?: UserRole | null },
  target: ScopedTarget,
  param?: string,
): string {
  const path = context.pathname || '';
  let area: RoleArea | 'public' = 'public';
  if (path.startsWith('/wardrobe')) {
    area = 'consumer';
  } else if (path.startsWith('/collector')) {
    area = 'collector';
  } else if (path.startsWith('/admin')) {
    area = 'admin';
  } else if (context.role) {
    area = context.role;
  }

  const prefix =
    area === 'consumer'
      ? '/wardrobe'
      : area === 'collector'
        ? '/collector'
        : area === 'admin'
          ? '/admin'
          : '';

  switch (target) {
    case 'explore':
      return `${prefix}/explore`;
    case 'drop-points':
      return area === 'admin' ? '/admin/drop-points' : `${prefix}/drop-points`;
    case 'brands':
      return area === 'admin' ? '/admin/brands' : '/brands';
    case 'recycler':
      if (area === 'admin') return '/admin/recycler';
      if (area === 'collector') return '/collector/recycler';
      return '/recycler';
    case 'garment': {
      const code = encodeURIComponent(param || '');
      return `${prefix}/g/${code}`;
    }
    case 'manifest': {
      const id = encodeURIComponent(param || '');
      if (area === 'admin') return `/admin/recycler/manifests/${id}`;
      if (area === 'collector') return `/collector/recycler/manifests/${id}`;
      return `/recycler/manifests/${id}`;
    }
  }
}
