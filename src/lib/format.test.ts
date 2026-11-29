import { describe, expect, it } from 'vitest';
import { dateLabel, display, durationLabel, splitOrigins, titleCase } from './format';

describe('durationLabel', () => {
  it('formats minutes and seconds', () => {
    expect(durationLabel(150)).toBe('2:30');
    expect(durationLabel(90)).toBe('1:30');
    expect(durationLabel(45)).toBe('45s');
    expect(durationLabel(null)).toBe('—');
    expect(durationLabel(0)).toBe('—');
  });
});

describe('titleCase', () => {
  it('handles accents and compound words', () => {
    expect(titleCase('washed-natural')).toBe('Washed-Natural');
    expect(titleCase('perù')).toBe('Perù');
    expect(titleCase(null)).toBe('—');
  });
});

describe('splitOrigins', () => {
  it('splits and trims comma lists', () => {
    expect(splitOrigins('Colombia, Ethiopia')).toEqual(['Colombia', 'Ethiopia']);
    expect(splitOrigins(null)).toEqual([]);
  });
});

describe('dateLabel', () => {
  it('formats valid dates and keeps invalid input', () => {
    expect(dateLabel('2026-01-05')).toBe('5 Jan 2026');
    expect(dateLabel('not-a-date')).toBe('not-a-date');
    expect(dateLabel(null)).toBe('—');
  });
});

describe('display', () => {
  it('shows a dash only for empty values', () => {
    expect(display(0)).toBe('0');
    expect(display('')).toBe('—');
    expect(display(null)).toBe('—');
  });
});
