import { describe, expect, it } from 'vitest';
import { APP_NAME } from './index';

describe('shared constants', () => {
  it('has correct APP_NAME', () => {
    expect(APP_NAME).toBe('Trce');
  });
});
