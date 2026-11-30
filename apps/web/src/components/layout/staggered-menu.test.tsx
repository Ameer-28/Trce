import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { StaggeredHamburgerButton } from './staggered-hamburger-button';
import { SiteHeaderMobileMenu } from './site-header-mobile-menu';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/explore',
}));

describe('React Bits StaggeredMenu Hamburger & Overlay', () => {
  it('merender tombol hamburger bergaya StaggeredMenu (teks bergulir + crosshair animasi)', () => {
    const closedHtml = renderToString(
      <StaggeredHamburgerButton isOpen={false} onClick={() => {}} />,
    );
    expect(closedHtml).toContain('aria-expanded="false"');
    expect(closedHtml).toContain('Menu');
    expect(closedHtml).toContain('Tutup');
    expect(closedHtml).toContain('rotate-90');

    const openHtml = renderToString(<StaggeredHamburgerButton isOpen={true} onClick={() => {}} />);
    expect(openHtml).toContain('aria-expanded="true"');
    expect(openHtml).toContain('-translate-y-4');
    expect(openHtml).toContain('rotate-45');
    expect(openHtml).toContain('-rotate-45');
  });

  it('tidak merender drawer ke DOM saat isOpen=false, dan merender prelayers + item bernomor saat isOpen=true', () => {
    const navItems = [
      { href: '/explore', label: 'Jelajah' },
      { href: '/drop-points', label: 'Titik Kumpul' },
      { href: '/recycler', label: 'Recycler' },
      { href: '/brands', label: 'Mitra Merek' },
    ];

    const closed = renderToString(
      <SiteHeaderMobileMenu
        isOpen={false}
        isDark={false}
        navItems={navItems}
        isAuthenticated={false}
        roleHome="/wardrobe"
        roleLabel="Buka Lemari"
        onClose={() => {}}
      />,
    );
    expect(closed).toBe('');

    const opened = renderToString(
      <SiteHeaderMobileMenu
        isOpen={true}
        isDark={false}
        navItems={navItems}
        isAuthenticated={false}
        roleHome="/wardrobe"
        roleLabel="Buka Lemari"
        onClose={() => {}}
      />,
    );
    expect(opened).toContain('role="dialog"');
    expect(opened).toContain('sm-prelayer');
    expect(opened).toContain('01');
    expect(opened).toContain('02');
    expect(opened).toContain('Jelajah');
    expect(opened).toContain('Titik Kumpul');
    expect(opened).toContain('mobile-header-search-input');
  });
});
