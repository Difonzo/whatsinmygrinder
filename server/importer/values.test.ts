import { describe, expect, it } from 'vitest';
import { numberFromPrice } from './values';

describe('numberFromPrice', () => {
  it('keeps numeric values', () => {
    expect(numberFromPrice(12.5)).toBe(12.5);
  });

  const valid: [string, number][] = [
    ['12,50 €', 12.5],
    ['€ 12.50', 12.5],
    ['1.234,56', 1234.56],
    ['1,234.56', 1234.56],
    ['$1,299.00', 1299],
    ['1.234', 1234],
    ['12', 12]
  ];
  for (const [input, expected] of valid) {
    it(`parses ${input}`, () => {
      expect(numberFromPrice(input)).toBe(expected);
    });
  }

  const invalid: (string | number | null | undefined)[] = [0, -5, '', 'abc', null, undefined];
  for (const input of invalid) {
    it(`rejects ${String(input)}`, () => {
      expect(numberFromPrice(input)).toBeNull();
    });
  }
});
