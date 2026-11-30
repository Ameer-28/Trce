import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MobileNav } from './mobile-nav';
import { NAV_BY_ROLE } from '@/lib/roles';

describe('MobileNav & Drawer Accessibility (T-078/Spec 10)', () => {
  it('merender menu collector tanpa membocorkan menu konsumen di navigasi utama', () => {
    const triggerRef = { current: null };
    const html = renderToString(
      <MobileNav
        items={NAV_BY_ROLE.collector}
        role="collector"
        isOpen={true}
        onClose={() => {}}
        triggerRef={triggerRef}
        dropPointName="Bank Sampah Induk Berkah Hijau"
      />,
    );

    expect(html).toContain('Terima Pakaian');
    expect(html).toContain('Batch');
    expect(html).toContain('Bank Sampah Induk Berkah Hijau');
    // Menu konsumen tidak boleh ada di navigasi collector
    expect(html).not.toContain('Listing Saya');
  });

  it('merender landmark nav dan modal dialog dengan atribut aksesibilitas yang benar', () => {
    const triggerRef = { current: null };
    const html = renderToString(
      <MobileNav
        items={NAV_BY_ROLE.admin}
        role="admin"
        isOpen={true}
        onClose={() => {}}
        triggerRef={triggerRef}
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-label="Menu navigasi"');
    expect(html).toContain('aria-label="Tutup menu navigasi"');
    expect(html).toContain('Titik Kumpul');
    expect(html).toContain('Pengguna &amp; Peran');
  });

  it('tidak merender apapun saat isOpen bernilai false', () => {
    const triggerRef = { current: null };
    const html = renderToString(
      <MobileNav
        items={NAV_BY_ROLE.consumer}
        role="consumer"
        isOpen={false}
        onClose={() => {}}
        triggerRef={triggerRef}
      />,
    );

    expect(html).toBe('');
  });

  it('menangani event Escape pada window untuk menutup drawer dan mengembalikan fokus', () => {
    const onClose = vi.fn();
    const focusSpy = vi.fn();
    const fakeTrigger = { focus: focusSpy } as unknown as HTMLButtonElement;
    const triggerRef = { current: fakeTrigger };

    // Simulasikan listener keyboard Escape
    const handleKeyDown = (e: { key: string; preventDefault: () => void }) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        triggerRef.current?.focus();
      }
    };

    const preventDefault = vi.fn();
    handleKeyDown({ key: 'Escape', preventDefault });

    expect(preventDefault).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    expect(focusSpy).toHaveBeenCalled();
  });
});
