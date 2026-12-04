import { describe, expect, it } from 'vitest';
import { archiveHref, emptyFilters, filterCoffees, readFilters, sameText, uniqueStrings } from './archive';
import { emptyCoffee, type Coffee } from './types';

function coffee(overrides: Partial<Coffee> = {}): Coffee {
  return { ...emptyCoffee(), slug: 'test', ...overrides };
}

const colombia = coffee({
  slug: 'colombia',
  name: 'Colombia Huila',
  roastery: 'Sey Coffee',
  producer: 'Juan Manchay',
  origin: 'Colombia',
  process: 'washed',
  brewMethod: 'filter',
  rating: 5,
  firstTasted: '2026-01-10',
  packageNotes: ['chocolate']
});
const ethiopia = coffee({
  slug: 'ethiopia',
  name: 'Ethiopia Guji',
  roastery: 'DAK',
  origin: 'Ethiopia, Kenya',
  process: 'natural',
  brewMethod: 'omni',
  rating: null,
  firstTasted: '2025-05-01'
});
const lowerCaseOrigin = coffee({ slug: 'lower', name: 'Lower', origin: 'colombia', rating: 3 });
const items = [colombia, ethiopia, lowerCaseOrigin];

describe('readFilters', () => {
  it('reads the known keys and defaults the sort', () => {
    expect(readFilters(new URLSearchParams('origin=Colombia&sort=rating'))).toEqual({
      ...emptyFilters,
      origin: 'Colombia',
      sort: 'rating'
    });
    expect(readFilters(new URLSearchParams()).sort).toBe('date');
  });

  it('drops unknown enum values', () => {
    const filters = readFilters(new URLSearchParams('sort=nope&roast=extra&rating=maybe&month=whenever'));
    expect(filters.sort).toBe('date');
    expect(filters.roast).toBe('');
    expect(filters.rating).toBe('');
    expect(filters.month).toBe('');
  });

  it('keeps exact ratings and valid months', () => {
    const filters = readFilters(new URLSearchParams('rating=4.5&month=2026-03'));
    expect(filters.rating).toBe('4.5');
    expect(filters.month).toBe('2026-03');
  });
});

describe('archiveHref', () => {
  it('omits empty filters and the default sort', () => {
    expect(archiveHref()).toBe('?view=archive');
    expect(archiveHref({ sort: 'date' })).toBe('?view=archive');
  });

  it('serialises active filters', () => {
    expect(archiveHref({ origin: 'Colombia', sort: 'name' })).toBe('?view=archive&origin=Colombia&sort=name');
    expect(archiveHref({ rating: '4.5', month: '2026-03' })).toBe('?view=archive&rating=4.5&month=2026-03');
  });
});

describe('sameText', () => {
  it('trims and ignores case', () => {
    expect(sameText(' Sey Coffee ', 'sey coffee')).toBe(true);
    expect(sameText(null, '')).toBe(true);
    expect(sameText(null, 'Sey')).toBe(false);
  });
});

describe('uniqueStrings', () => {
  it('trims, deduplicates case-insensitively and sorts', () => {
    expect(uniqueStrings([' Colombia ', 'colombia', 'Ethiopia', null, ''])).toEqual(['Colombia', 'Ethiopia']);
  });
});

describe('filterCoffees', () => {
  it('matches origins case-insensitively', () => {
    expect(filterCoffees(items, { ...emptyFilters, origin: 'COLOMBIA' }).map((item) => item.slug)).toEqual(['colombia', 'lower']);
  });

  it('matches roastery and process with trimmed, case-insensitive values', () => {
    expect(filterCoffees(items, { ...emptyFilters, roastery: ' sey coffee ' })).toEqual([colombia]);
    expect(filterCoffees(items, { ...emptyFilters, process: 'WASHED' })).toEqual([colombia]);
  });

  it('filters by rating and searches across notes and producers', () => {
    expect(filterCoffees(items, { ...emptyFilters, rating: 'unrated' }).map((item) => item.slug)).toEqual(['ethiopia']);
    expect(filterCoffees(items, { ...emptyFilters, rating: '5' }).map((item) => item.slug)).toEqual(['colombia']);
    expect(filterCoffees(items, { ...emptyFilters, search: 'chocolate' }).map((item) => item.slug)).toEqual(['colombia']);
    expect(filterCoffees(items, { ...emptyFilters, search: '  MANCHAY ' }).map((item) => item.slug)).toEqual(['colombia']);
  });

  it('filters by the month of the first tasting', () => {
    expect(filterCoffees(items, { ...emptyFilters, month: '2026-01' }).map((item) => item.slug)).toEqual(['colombia']);
    expect(filterCoffees(items, { ...emptyFilters, month: '2026-02' })).toEqual([]);
  });

  it('sorts by rating and by name', () => {
    expect(filterCoffees(items, { ...emptyFilters, sort: 'rating' }).map((item) => item.slug)).toEqual(['colombia', 'lower', 'ethiopia']);
    expect(filterCoffees(items, { ...emptyFilters, sort: 'name' }).map((item) => item.name)).toEqual([
      'Colombia Huila',
      'Ethiopia Guji',
      'Lower'
    ]);
  });
});
