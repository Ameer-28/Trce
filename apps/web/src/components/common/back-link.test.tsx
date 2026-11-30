import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BackLink } from './back-link';
import { DensityProvider } from '@/components/layout/density-context';

vi.mock('next/navigation', () => ({
  usePathname: () => '/explore',
}));

describe('BackLink Component (T2 · B3 · D15)', () => {
  it('merender tautan kembali dengan data-testid="back-link" dan atribut aksesibilitas', () => {
    const html = renderToString(<BackLink />);
    expect(html).toContain('data-testid="back-link"');
    expect(html).toContain('Kembali ke Beranda');
    expect(html).toContain('href="/"');
    expect(html).toContain('min-h-[44px]');
  });

  it('mendukung override eksplisit href dan label', () => {
    const html = renderToString(<BackLink href="/collector" label="Panel Petugas" />);
    expect(html).toContain('href="/collector"');
    expect(html).toContain('Kembali ke Panel Petugas');
  });

  it('menerapkan target sentuh min-h-[48px] saat density="comfortable" (coarse touch / petugas)', () => {
    const html = renderToString(
      <DensityProvider value="comfortable">
        <BackLink href="/collector" label="Panel Petugas" />
      </DensityProvider>,
    );
    expect(html).toContain('min-h-[48px]');
  });
});
