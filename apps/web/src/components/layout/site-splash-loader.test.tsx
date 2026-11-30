import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SiteSplashLoader } from './site-splash-loader';

describe('SiteSplashLoader', () => {
  it('renders logo-only splash screen with accessible status semantics and no extra card or text', () => {
    const html = renderToString(<SiteSplashLoader />);

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-label="Memuat halaman Trce"');
    expect(html).toContain('data-testid="site-splash-loader"');
    expect(html).toContain('data-splash-phase="entering"');
    expect(html).toContain('/trce-logo-v2.png');
    expect(html).toContain('alt="Logo Trce"');
    expect(html).toContain('trce-splash-logo');

    expect(html).not.toContain('trce-glass-dark');
    expect(html).not.toContain('trce-logo-mask');
    expect(html).not.toContain('trce-splash-sweep');
    expect(html).not.toContain('trce-splash-ring');
    expect(html).not.toContain('trce-splash-bar');
    expect(html).not.toContain('Identitas Tekstil Sirkular');
    expect(html).not.toContain('Menyiapkan ekosistem sirkular Anda');
  });
});
