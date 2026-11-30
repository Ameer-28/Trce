import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { extractSelectOptions } from '@/lib/select-options';
import { Select } from './select';

describe('Custom Frosted Select & Option Extraction', () => {
  it('extracts option values and labels from option children cleanly', () => {
    const items = extractSelectOptions(
      <>
        <option value="all">Semua Kota</option>
        <option value="jkt" disabled>
          Jakarta (Penuh)
        </option>
      </>,
    );

    expect(items).toEqual([
      { value: 'all', label: 'Semua Kota', disabled: false },
      { value: 'jkt', label: 'Jakarta (Penuh)', disabled: true },
    ]);
  });

  it('renders accessible frosted combobox trigger without duplicating id on hidden select', () => {
    const handleChange = vi.fn();
    const html = renderToString(
      <Select id="filter-city" value="bdg" onChange={handleChange} aria-label="Pilih Kota">
        <option value="jkt">Jakarta</option>
        <option value="bdg">Bandung</option>
      </Select>,
    );

    expect(html).toContain('role="combobox"');
    expect(html).toContain('id="filter-city"');
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('Bandung');
    const idMatches = html.match(/id="filter-city"/g) ?? [];
    expect(idMatches).toHaveLength(1);
  });
});
