import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ScrollWordReveal } from './scroll-word-reveal';

describe('ScrollWordReveal Component (GSAP + ScrollTrigger)', () => {
  it('renders text split into individual words with reveal-word class', () => {
    const html = renderToString(
      <ScrollWordReveal as="h2" text="Platform sirkular pakaian" className="test-headline" />,
    );

    expect(html).toContain('test-headline');
    expect(html).toContain('Platform');
    expect(html).toContain('sirkular');
    expect(html).toContain('pakaian');
    expect(html).toContain('reveal-word');
  });

  it('applies highlight class to words present in highlightPhrase', () => {
    const html = renderToString(
      <ScrollWordReveal
        as="h1"
        text="Kartu Pakaian Digital platform sirkular untuk masa depan."
        highlightPhrase="platform sirkular"
        highlightClassName="text-lime-400"
      />,
    );

    expect(html).toContain('text-lime-400');
    expect(html).toContain('platform');
    expect(html).toContain('sirkular');
  });

  it('renders semantic tag specified by "as" prop', () => {
    const htmlH1 = renderToString(<ScrollWordReveal as="h1" text="Judul Utama" />);
    expect(htmlH1.startsWith('<h1')).toBe(true);

    const htmlH2 = renderToString(<ScrollWordReveal as="h2" text="Sub Judul" />);
    expect(htmlH2.startsWith('<h2')).toBe(true);
  });
});
