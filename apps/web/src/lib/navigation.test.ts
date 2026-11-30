import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT_ROUTES, getParent } from './navigation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_DIR = path.resolve(__dirname, '../app');

function getAllPageRoutes(dir: string, baseDir = dir): string[] {
  let routes: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      routes = routes.concat(getAllPageRoutes(fullPath, baseDir));
    } else if (entry.isFile() && entry.name === 'page.tsx') {
      const relPath = path.relative(baseDir, fullPath);
      // Buang route groups seperti (public), (auth), (app), (collector), (admin) dan file name page.tsx
      const segments = relPath
        .split(path.sep)
        .slice(0, -1)
        .filter((seg) => !seg.startsWith('(') || !seg.endsWith(')'));

      const route = '/' + segments.join('/');
      routes.push(route === '//' ? '/' : route);
    }
  }

  return routes;
}

describe('Navigation Universal Parent Architecture (T1 · B3 · D15)', () => {
  it('semua berkas page.tsx di apps/web/src/app wajib terdaftar di ROOT_ROUTES atau memiliki induk logis via getParent()', () => {
    const pages = getAllPageRoutes(APP_DIR);
    expect(pages.length).toBeGreaterThan(0);

    for (const page of pages) {
      const isRoot = ROOT_ROUTES.has(page);
      const parentInfo = getParent(page);

      const isValid = isRoot || parentInfo !== null;
      if (!isValid) {
        throw new Error(
          `Halaman baru terdeteksi: "${page}" belum dideklarasikan di ROOT_ROUTES atau ROUTE_PARENTS (navigation.ts). Wajib deklarasi induk logis!`,
        );
      }
      expect(isValid).toBe(true);
    }
  });

  it('mengembalikan null untuk root routes yang sah', () => {
    expect(getParent('/')).toBeNull();
    expect(getParent('/wardrobe')).toBeNull();
    expect(getParent('/collector')).toBeNull();
    expect(getParent('/admin/drop-points')).toBeNull();
    expect(getParent('/admin')).toBeNull();
  });

  it('menyelesaikan induk logis untuk rute publik dan autentikasi ke Beranda (/)', () => {
    expect(getParent('/login')).toEqual({ parent: '/', label: 'Beranda' });
    expect(getParent('/register')).toEqual({ parent: '/', label: 'Beranda' });
    expect(getParent('/explore')).toEqual({ parent: '/', label: 'Beranda' });
    expect(getParent('/drop-points')).toEqual({ parent: '/', label: 'Beranda' });
    expect(getParent('/brands')).toEqual({ parent: '/', label: 'Beranda' });
  });

  it('menyelesaikan induk rute area collector/admin (/recycler) ke Panel Titik Kumpul (/collector)', () => {
    expect(getParent('/recycler')).toEqual({ parent: '/collector', label: 'Panel Titik Kumpul' });
  });

  it('menyelesaikan induk rute dinamis paspor publik /g/[code] ke Beranda (/)', () => {
    expect(getParent('/g/TR-2K9M4P7V')).toEqual({ parent: '/', label: 'Beranda' });
    expect(getParent('/g/TR-B27E9W1A')).toEqual({ parent: '/', label: 'Beranda' });
  });

  it('menyelesaikan induk rute dinamis /wardrobe/[id]/end-of-life ke Lemari Pakaian (/wardrobe)', () => {
    expect(getParent('/wardrobe/garm-01/end-of-life')).toEqual({
      parent: '/wardrobe',
      label: 'Lemari Pakaian',
    });
  });

  it('menyelesaikan induk rute dinamis /collector/batches/[id] ke Panel Titik Kumpul (/collector)', () => {
    expect(getParent('/collector/batches/batch-uuid-123')).toEqual({
      parent: '/collector',
      label: 'Panel Titik Kumpul',
    });
  });

  it('menyelesaikan induk rute dinamis /recycler/manifests/[id] ke Portal Recycler (/recycler)', () => {
    expect(getParent('/recycler/manifests/batch-uuid-456')).toEqual({
      parent: '/recycler',
      label: 'Portal Recycler',
    });
  });

  it('menyelesaikan induk rute admin /admin/users ke /admin/drop-points dan rute role-scoped baru', () => {
    expect(getParent('/admin/users')).toEqual({
      parent: '/admin/drop-points',
      label: 'Manajemen Titik Kumpul',
    });
    expect(getParent('/wardrobe/explore')).toEqual({
      parent: '/wardrobe',
      label: 'Lemari Pakaian',
    });
    expect(getParent('/wardrobe/g/TR-2K9M4P7V')).toEqual({
      parent: '/wardrobe',
      label: 'Lemari Pakaian',
    });
    expect(getParent('/collector/batches')).toEqual({
      parent: '/collector',
      label: 'Panel Titik Kumpul',
    });
    expect(getParent('/collector/recycler/manifests/m1')).toEqual({
      parent: '/collector/recycler',
      label: 'Portal Recycler',
    });
    expect(getParent('/admin/recycler/manifests/m1')).toEqual({
      parent: '/admin/recycler',
      label: 'Portal Recycler',
    });
  });
});
