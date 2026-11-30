import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LIFECYCLE_STAGES } from './circular-lifecycle-data';
import { CircularLifecycleHero } from './circular-lifecycle-hero';

describe('CircularLifecycleHero', () => {
  it('merender hanya diagram motion murni dengan 4 tahap dan panah tanpa kotak kontrol atau penjelasan', () => {
    const html = renderToString(<CircularLifecycleHero />).replaceAll('&amp;', '&');

    expect(html).toContain('Diagram alur hidup pakaian sirkular Trce');
    for (const stage of LIFECYCLE_STAGES) {
      expect(html).toContain(encodeURIComponent(stage.spriteSrc));
      expect(html).toContain(encodeURIComponent(stage.arrowSrc));
    }
    expect(html).not.toContain('trce-glass');
    expect(html).not.toContain('trce-flow-orbit');
    expect(html).not.toContain('<ellipse');
    expect(html).not.toContain('lifecycle-active-caption');
    expect(html).not.toContain('Jeda');
    expect(html).not.toContain('Putar');
  });
});
