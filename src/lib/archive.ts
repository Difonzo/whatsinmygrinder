import type { Coffee } from './types';
import { splitOrigins } from './format';

export const filterKeys = ['search', 'origin', 'roastery', 'brewMethod', 'roast', 'process', 'decaf', 'rating', 'month', 'sort'] as const;

export type FilterKey = (typeof filterKeys)[number];
export type ArchiveFilters = Record<FilterKey, string>;

export const starValues = Array.from({ length: 10 }, (_, index) => String((index + 1) / 2));

export const emptyFilters: ArchiveFilters = {
  search: '',
  origin: '',
  roastery: '',
  brewMethod: '',
  roast: '',
  process: '',
  decaf: '',
  rating: '',
  month: '',
  sort: 'date'
};

const allowedValues: Partial<Record<FilterKey, readonly string[]>> = {
  brewMethod: ['', 'filter', 'espresso', 'omni', 'filter,omni', 'espresso,omni'],
  roast: ['', 'light', 'medium', 'dark'],
  decaf: ['', 'yes', 'no'],
  rating: ['', 'rated', 'unrated', ...starValues],
  sort: ['date', 'rating', 'name', 'roastery']
};

export function readFilters(params: URLSearchParams): ArchiveFilters {
  const filters = Object.fromEntries(filterKeys.map((key) => [key, params.get(key) ?? ''])) as ArchiveFilters;
  for (const key of filterKeys) {
    const options = allowedValues[key];
    if (options && !options.includes(filters[key])) {
      filters[key] = key === 'sort' ? emptyFilters.sort : '';
    }
  }
  if (filters.month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(filters.month)) filters.month = '';
  return filters;
}

export function archiveHref(filters: Partial<ArchiveFilters> = {}): string {
  const merged = { ...emptyFilters, ...filters };
  const params = new URLSearchParams([['view', 'archive']]);
  for (const key of filterKeys) {
    const value = merged[key];
    if (value && !(key === 'sort' && value === 'date')) params.set(key, value);
  }
  return `?${params.toString()}`;
}

export function sameText(a: string | null, b: string | null): boolean {
  return (a ?? '').trim().toLocaleLowerCase('en') === (b ?? '').trim().toLocaleLowerCase('en');
}

export function uniqueStrings(values: (string | null)[]): string[] {
  const seen = new Map<string, string>();
  for (const value of values) {
    const text = value?.trim();
    if (!text) continue;
    const key = text.toLocaleLowerCase('en');
    if (!seen.has(key)) seen.set(key, text);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
}

export function filterCoffees(items: Coffee[], filters: ArchiveFilters): Coffee[] {
  const search = filters.search.trim().toLocaleLowerCase('en');
  const methods = filters.brewMethod.split(',').filter(Boolean);
  const exactRating = filters.rating && !['rated', 'unrated'].includes(filters.rating) ? Number(filters.rating) : null;
  const byName = (a: Coffee, b: Coffee) => (a.name ?? '').localeCompare(b.name ?? '');

  return items
    .filter((coffee) => {
      const haystack = [
        coffee.name,
        coffee.description,
        coffee.roastery,
        coffee.producer,
        coffee.origin,
        coffee.region,
        coffee.variety,
        coffee.process,
        coffee.packageNotes.join(' '),
        coffee.myNotes
      ]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('en');

      return (
        (!search || haystack.includes(search)) &&
        (!filters.origin || splitOrigins(coffee.origin).some((origin) => sameText(origin, filters.origin))) &&
        (!filters.roastery || sameText(coffee.roastery, filters.roastery)) &&
        (!methods.length || methods.includes(coffee.brewMethod ?? '')) &&
        (!filters.roast || coffee.roast === filters.roast) &&
        (!filters.process || sameText(coffee.process, filters.process)) &&
        (!filters.decaf || coffee.decaf === (filters.decaf === 'yes')) &&
        (!filters.rating ||
          (filters.rating === 'rated'
            ? coffee.rating !== null
            : filters.rating === 'unrated'
              ? coffee.rating === null
              : coffee.rating === exactRating)) &&
        (!filters.month || (coffee.firstTasted?.slice(0, 7) ?? '') === filters.month)
      );
    })
    .sort((a, b) => {
      if (filters.sort === 'rating') return (b.rating ?? -1) - (a.rating ?? -1) || byName(a, b);
      if (filters.sort === 'name') return byName(a, b);
      if (filters.sort === 'roastery') return (a.roastery ?? '').localeCompare(b.roastery ?? '') || byName(a, b);
      return (b.firstTasted ?? '').localeCompare(a.firstTasted ?? '') || byName(a, b);
    });
}
