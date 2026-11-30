export interface RouteParentInfo {
  parent: string;
  label: string;
}

/**
 * Rute beranda utama yang tidak memiliki tombol kembali (merupakan root navigasi).
 */
export const ROOT_ROUTES = new Set<string>([
  '/',
  '/wardrobe',
  '/collector',
  '/admin/drop-points',
  '/admin',
]);

/**
 * Pemetaan rute statis ke induk logis dan label deskriptif tujuan (B3 / D15).
 */
export const ROUTE_PARENTS: Record<string, RouteParentInfo> = {
  // Halaman publik & autentikasi -> Induk: Beranda (/)
  '/login': { parent: '/', label: 'Beranda' },
  '/register': { parent: '/', label: 'Beranda' },
  '/explore': { parent: '/', label: 'Beranda' },
  '/drop-points': { parent: '/', label: 'Beranda' },
  '/brands': { parent: '/', label: 'Beranda' },

  // Halaman area petugas titik kumpul & mitra daur ulang (collector) -> Induk: /collector
  '/recycler': { parent: '/collector', label: 'Panel Titik Kumpul' },
  '/collector/batches': { parent: '/collector', label: 'Panel Titik Kumpul' },
  '/collector/recycler': { parent: '/collector', label: 'Panel Titik Kumpul' },
  '/collector/drop-points': { parent: '/collector', label: 'Panel Titik Kumpul' },
  '/collector/explore': { parent: '/collector', label: 'Panel Titik Kumpul' },
  '/collector/profile': { parent: '/collector', label: 'Panel Titik Kumpul' },

  // Halaman area konsumen -> Induk: /wardrobe
  '/wardrobe/new': { parent: '/wardrobe', label: 'Lemari Pakaian' },
  '/wardrobe/listings': { parent: '/wardrobe', label: 'Lemari Pakaian' },
  '/wardrobe/requests': { parent: '/wardrobe', label: 'Lemari Pakaian' },
  '/wardrobe/explore': { parent: '/wardrobe', label: 'Lemari Pakaian' },
  '/wardrobe/drop-points': { parent: '/wardrobe', label: 'Lemari Pakaian' },
  '/wardrobe/profile': { parent: '/wardrobe', label: 'Lemari Pakaian' },

  // Halaman area admin -> Induk: /admin/drop-points
  '/admin/users': { parent: '/admin/drop-points', label: 'Manajemen Titik Kumpul' },
  '/admin/recycler': { parent: '/admin/drop-points', label: 'Manajemen Titik Kumpul' },
  '/admin/brands': { parent: '/admin/drop-points', label: 'Manajemen Titik Kumpul' },
  '/admin/explore': { parent: '/admin/drop-points', label: 'Manajemen Titik Kumpul' },
  '/admin/profile': { parent: '/admin/drop-points', label: 'Manajemen Titik Kumpul' },
};

/**
 * Menemukan induk logis dan label untuk rute statis maupun dinamis (B3 / D15).
 * Tautan menuju induk deterministik (href), bukan history.back().
 */
export function getParent(pathname: string): RouteParentInfo | null {
  if (!pathname || ROOT_ROUTES.has(pathname)) {
    return null;
  }

  // 1. Cek rute statis terdaftar
  if (ROUTE_PARENTS[pathname]) {
    return ROUTE_PARENTS[pathname];
  }

  // 2. Rute dinamis Paspor per peran & publik
  if (/^\/g\/[^/]+$/.test(pathname)) {
    return { parent: '/', label: 'Beranda' };
  }
  if (/^\/wardrobe\/g\/[^/]+$/.test(pathname)) {
    return { parent: '/wardrobe', label: 'Lemari Pakaian' };
  }
  if (/^\/collector\/g\/[^/]+$/.test(pathname)) {
    return { parent: '/collector', label: 'Panel Titik Kumpul' };
  }
  if (/^\/admin\/g\/[^/]+$/.test(pathname)) {
    return { parent: '/admin/drop-points', label: 'Manajemen Titik Kumpul' };
  }

  // 3. Rute dinamis Akhir Masa Pakai: /wardrobe/[id]/end-of-life -> /wardrobe
  if (/^\/wardrobe\/[^/]+\/end-of-life$/.test(pathname)) {
    return { parent: '/wardrobe', label: 'Lemari Pakaian' };
  }

  // 4. Rute dinamis Batch Titik Kumpul: /collector/batches/[id] -> /collector
  if (/^\/collector\/batches\/[^/]+$/.test(pathname)) {
    return { parent: '/collector', label: 'Panel Titik Kumpul' };
  }

  // 5. Rute dinamis Manifest Inbound Recycler (publik, collector, admin)
  if (/^\/recycler\/manifests\/[^/]+$/.test(pathname)) {
    return { parent: '/recycler', label: 'Portal Recycler' };
  }
  if (/^\/collector\/recycler\/manifests\/[^/]+$/.test(pathname)) {
    return { parent: '/collector/recycler', label: 'Portal Recycler' };
  }
  if (/^\/admin\/recycler\/manifests\/[^/]+$/.test(pathname)) {
    return { parent: '/admin/recycler', label: 'Portal Recycler' };
  }

  // 6. Fallback pemotongan segmen URL bertingkat
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 1) {
    segments.pop();
    const parentPath = '/' + segments.join('/');
    return {
      parent: parentPath,
      label: 'Halaman Sebelumnya',
    };
  }

  return { parent: '/', label: 'Beranda' };
}
