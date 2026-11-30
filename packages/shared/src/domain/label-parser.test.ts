import { describe, expect, it } from 'vitest';
import { parseCareLabelText } from './label-parser';

describe('parseCareLabelText (T-202 OCR/Text Parser)', () => {
  it('parses single 100% cotton in English', () => {
    const res = parseCareLabelText('100% COTTON - MADE IN INDONESIA');
    expect(res.confidence).toBe('high');
    expect(res.totalPercentage).toBe(100);
    expect(res.fibers).toEqual([{ fiber_type: 'cotton', percentage: 100 }]);
  });

  it('parses single 100% katun in Indonesian', () => {
    const res = parseCareLabelText('BAHAN: 100% KATUN ALAMI');
    expect(res.confidence).toBe('high');
    expect(res.fibers).toEqual([{ fiber_type: 'cotton', percentage: 100 }]);
  });

  it('parses blend with percent first (95% Cotton 5% Spandex)', () => {
    const res = parseCareLabelText('SHELL: 95% Cotton, 5% Spandex. WASH SEPARATELY.');
    expect(res.confidence).toBe('high');
    expect(res.totalPercentage).toBe(100);
    expect(res.fibers).toEqual([
      { fiber_type: 'cotton', percentage: 95 },
      { fiber_type: 'elastane', percentage: 5 },
    ]);
  });

  it('parses blend with fiber name first (Katun 95%, Elastana 5%)', () => {
    const res = parseCareLabelText('Komposisi: Katun 95%, Elastana 5%');
    expect(res.confidence).toBe('high');
    expect(res.totalPercentage).toBe(100);
    expect(res.fibers).toEqual([
      { fiber_type: 'cotton', percentage: 95 },
      { fiber_type: 'elastane', percentage: 5 },
    ]);
  });

  it('parses polyester, linen, and viscose synonyms', () => {
    const resRayon = parseCareLabelText('100% Rayon / Viskosa');
    expect(resRayon.fibers[0]?.fiber_type).toBe('viscose');

    const resPolyester = parseCareLabelText('100% POLIESTER');
    expect(resPolyester.fibers[0]?.fiber_type).toBe('polyester');

    const resLinen = parseCareLabelText('100% LINEN');
    expect(resLinen.fibers[0]?.fiber_type).toBe('linen');
  });

  it('returns medium confidence if total percentage is not 100%', () => {
    const res = parseCareLabelText('Contains 80% Cotton and other unlisted fibers');
    expect(res.confidence).toBe('medium');
    expect(res.totalPercentage).toBe(80);
    expect(res.fibers).toEqual([{ fiber_type: 'cotton', percentage: 80 }]);
  });

  it('returns low confidence when no recognizable fibers are found', () => {
    const res = parseCareLabelText('DO NOT BLEACH, IRON AT LOW TEMP');
    expect(res.confidence).toBe('low');
    expect(res.totalPercentage).toBe(0);
    expect(res.fibers).toEqual([]);
  });

  it('handles empty or non-string input safely', () => {
    expect(parseCareLabelText('')).toEqual({
      fibers: [],
      confidence: 'low',
      totalPercentage: 0,
      rawMatches: [],
    });
    // @ts-expect-error test invalid argument
    expect(parseCareLabelText(null)).toEqual({
      fibers: [],
      confidence: 'low',
      totalPercentage: 0,
      rawMatches: [],
    });
  });

  it('matches fiber synonyms using prefix or includes for compound words', () => {
    const resPrefix = parseCareLabelText('100% cottoncombed');
    expect(resPrefix.fibers[0]?.fiber_type).toBe('cotton');

    const resIncludes = parseCareLabelText('100% superpolyester');
    expect(resIncludes.fibers[0]?.fiber_type).toBe('polyester');
  });

  it('returns null fiber type and low confidence for unknown fiber names', () => {
    const res = parseCareLabelText('100% zzzunknownxyz');
    expect(res.fibers).toEqual([]);
    expect(res.confidence).toBe('low');
  });
});
