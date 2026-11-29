import { describe, expect, it } from 'vitest';
import { isValidSlug, makeSlug } from './slug';

describe('makeSlug', () => {
  it('normalises names into slugs', () => {
    expect(makeSlug('Café & Co.')).toBe('cafe-co');
    expect(makeSlug('  ACME  Colombia Huila  ')).toBe('acme-colombia-huila');
  });
});

describe('isValidSlug', () => {
  it('accepts only lowercase letters, numbers and hyphens', () => {
    expect(isValidSlug('acme-colombia-1')).toBe(true);
    expect(isValidSlug('Acme')).toBe(false);
    expect(isValidSlug('acme_coffee')).toBe(false);
    expect(isValidSlug('')).toBe(false);
  });
});
