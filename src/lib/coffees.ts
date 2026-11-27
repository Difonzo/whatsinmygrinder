import type { Coffee, CoffeeData } from './types';

const records = import.meta.glob<CoffeeData>('../../data/coffees/*.json', {
  eager: true,
  import: 'default'
});

export const coffees: Coffee[] = Object.entries(records).map(([path, data]) => ({
  ...(data as CoffeeData),
  slug: path.split('/').pop()!.replace(/\.json$/, '')
}));

export function splitOrigins(origin: string | null): string[] {
  return origin ? origin.split(',').map((part) => part.trim()).filter(Boolean) : [];
}

export function dateLabel(date: string | null): string {
  if (!date) return '—';
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.valueOf())
    ? date
    : new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }).format(parsed);
}

export function display(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === '' ? '—' : String(value);
}

export function titleCase(value: string | null): string {
  if (!value) return '—';
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}
