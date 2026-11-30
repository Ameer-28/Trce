import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RoleBadge } from './role-badge';

describe('RoleBadge (T-075/Spec 3)', () => {
  it('merender teks dan ikon untuk peran collector (Petugas)', () => {
    const html = renderToString(<RoleBadge role="collector" />);
    expect(html).toContain('role="status"');
    expect(html).toContain('Petugas');
    // Memastikan bukan hanya warna: elemen memuat teks dan svg ikon
    expect(html).toContain('<svg');
    expect(html).toContain('bg-[#E3F3F0]');
  });

  it('merender teks dan ikon untuk peran admin (Admin)', () => {
    const html = renderToString(<RoleBadge role="admin" />);
    expect(html).toContain('role="status"');
    expect(html).toContain('Admin');
    expect(html).toContain('<svg');
    expect(html).toContain('bg-[#061716]');
  });

  it('merender teks dan ikon untuk peran consumer (Konsumen)', () => {
    const html = renderToString(<RoleBadge role="consumer" />);
    expect(html).toContain('role="status"');
    expect(html).toContain('Konsumen');
    expect(html).toContain('<svg');
    expect(html).toContain('bg-[#0F766E]/12');
  });
});
