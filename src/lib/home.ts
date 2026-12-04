import type { Coffee } from './types';
import type { ArchiveFilters } from './archive';
import { splitOrigins, titleCase } from './format';

export const statIds = [
  'coffees',
  'roasteries',
  'origins',
  'averageRating',
  'filter',
  'espresso',
  'decaf',
  'lightRoasts',
  'topRoastery',
  'topOrigin',
  'topProcess',
  'topNote'
] as const;

export type StatId = (typeof statIds)[number];

export interface HomeStat {
  id: StatId;
  value: string;
  label: string;
  text: boolean;
  filters: Partial<ArchiveFilters>;
  title?: string;
}

export interface RatingBucket {
  rating: number;
  label: string;
  count: number;
}

export interface TimelineMonth {
  key: string;
  label: string;
  count: number;
  averageRating: number | null;
}

interface FrequentValue {
  name: string;
  count: number;
}

function mostFrequent(values: string[]): FrequentValue | null {
  const counts: Record<string, number> = Object.create(null);
  values.forEach((value) => {
    counts[value] = (counts[value] ?? 0) + 1;
  });
  const [name, count] = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [];
  return name ? { name, count } : null;
}

function mostFrequentNote(items: Coffee[]): FrequentValue | null {
  const counts: Record<string, FrequentValue> = Object.create(null);
  items.forEach((coffee) =>
    coffee.packageNotes.forEach((note) => {
      const text = note.trim();
      if (!text) return;
      const key = text.toLocaleLowerCase('en');
      counts[key] ??= { name: text, count: 0 };
      counts[key].count += 1;
    })
  );
  return Object.values(counts).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'en'))[0] ?? null;
}

function bestRoastery(items: Coffee[]) {
  const groups: Record<string, Coffee[]> = Object.create(null);
  items.forEach((coffee) => {
    if (!coffee.roastery) return;
    groups[coffee.roastery] ??= [];
    groups[coffee.roastery].push(coffee);
  });
  const ranked = Object.entries(groups)
    .map(([name, group]) => {
      const good = group.filter((coffee) => coffee.rating! >= 4);
      return {
        name,
        goodCount: good.length,
        average: group.reduce((sum, coffee) => sum + coffee.rating!, 0) / group.length
      };
    })
    .sort((a, b) => b.goodCount - a.goodCount || b.average - a.average || a.name.localeCompare(b.name));
  return ranked[0]?.goodCount ? ranked[0] : null;
}

function ratedCoffees(items: Coffee[]) {
  return items.filter((coffee) => coffee.rating !== null);
}

function buildStat(id: StatId, items: Coffee[], rated: Coffee[]): HomeStat {
  const roasteries = new Set(
    items.map((coffee) => coffee.roastery?.trim().toLocaleLowerCase('en')).filter((name): name is string => Boolean(name))
  ).size;
  const origins = new Set(items.flatMap((coffee) => splitOrigins(coffee.origin).map((origin) => origin.toLocaleLowerCase('en')))).size;
  const averageRating = rated.length ? (rated.reduce((sum, coffee) => sum + coffee.rating!, 0) / rated.length).toFixed(1) : '—';
  const topRoastery = bestRoastery(rated);
  const topOrigin = mostFrequent(items.flatMap((coffee) => splitOrigins(coffee.origin)));
  const topProcess = mostFrequent(items.map((coffee) => coffee.process).filter((value): value is string => value !== null));
  const topNote = mostFrequentNote(items);

  switch (id) {
    case 'coffees':
      return { id, value: String(items.length), label: 'coffees in archive', text: false, filters: {} };
    case 'roasteries':
      return { id, value: String(roasteries), label: 'roasteries', text: false, filters: { sort: 'roastery' } };
    case 'origins':
      return { id, value: String(origins), label: 'origins', text: false, filters: { sort: 'name' } };
    case 'averageRating':
      return {
        id,
        value: averageRating,
        label: `average rating · ${rated.length} ratings`,
        text: false,
        filters: { sort: 'rating' },
        title: `Average of ${rated.length} ratings`
      };
    case 'filter':
      return {
        id,
        value: String(items.filter((coffee) => coffee.brewMethod === 'filter' || coffee.brewMethod === 'omni').length),
        label: 'filter coffees',
        text: false,
        filters: { brewMethod: 'filter,omni' }
      };
    case 'espresso':
      return {
        id,
        value: String(items.filter((coffee) => coffee.brewMethod === 'espresso' || coffee.brewMethod === 'omni').length),
        label: 'espresso coffees',
        text: false,
        filters: { brewMethod: 'espresso,omni' }
      };
    case 'decaf':
      return {
        id,
        value: String(items.filter((coffee) => coffee.decaf).length),
        label: 'decaf coffees',
        text: false,
        filters: { decaf: 'yes' }
      };
    case 'lightRoasts':
      return {
        id,
        value: String(items.filter((coffee) => coffee.roast === 'light').length),
        label: 'light roasts',
        text: false,
        filters: { roast: 'light' }
      };
    case 'topRoastery':
      return {
        id,
        value: topRoastery?.name ?? '—',
        label: `top roastery${topRoastery ? ` · ${topRoastery.goodCount} rated 4+` : ''}`,
        text: true,
        filters: topRoastery ? { roastery: topRoastery.name } : {},
        title: 'Most coffees rated 4 or higher; ties go to the higher average.'
      };
    case 'topOrigin':
      return {
        id,
        value: topOrigin?.name ?? '—',
        label: `top origin${topOrigin ? ` · ${topOrigin.count} coffees` : ''}`,
        text: true,
        filters: topOrigin ? { origin: topOrigin.name } : {},
        title: topOrigin ? `${topOrigin.count} coffees from this origin` : undefined
      };
    case 'topProcess':
      return {
        id,
        value: topProcess?.name ? titleCase(topProcess.name) : '—',
        label: `top process${topProcess ? ` · ${topProcess.count} coffees` : ''}`,
        text: true,
        filters: topProcess ? { process: topProcess.name } : {},
        title: topProcess ? `${topProcess.count} coffees with this process` : undefined
      };
    case 'topNote':
      return {
        id,
        value: topNote?.name ?? '—',
        label: `most tasted note${topNote ? ` · ${topNote.count} coffees` : ''}`,
        text: true,
        filters: topNote ? { search: topNote.name } : {},
        title: topNote ? `Found in ${topNote.count} coffees` : undefined
      };
  }
}

/** Builds the home statistics in the order and selection requested by `data/site.json`. */
export function buildHomeStats(items: Coffee[], ids: readonly StatId[]): HomeStat[] {
  const rated = ratedCoffees(items);
  const seen = new Set<StatId>();
  const stats: HomeStat[] = [];
  ids.forEach((id) => {
    if (seen.has(id)) return;
    seen.add(id);
    stats.push(buildStat(id, items, rated));
  });
  return stats;
}

/** Returns the manually pinned ranking when `slugs` is set, otherwise the best rated coffees. */
export function rankingCoffees(items: Coffee[], slugs: readonly string[], limit: number): Coffee[] {
  if (limit <= 0) return [];
  if (slugs.length) {
    const bySlug = new Map(items.map((coffee) => [coffee.slug, coffee]));
    const picked = slugs.map((slug) => bySlug.get(slug)).filter((coffee): coffee is Coffee => coffee !== undefined);
    if (picked.length) return picked.slice(0, limit);
  }
  return ratedCoffees(items)
    .sort(
      (a, b) =>
        b.rating! - a.rating! || (b.firstTasted ?? '').localeCompare(a.firstTasted ?? '') || (a.name ?? '').localeCompare(b.name ?? '')
    )
    .slice(0, limit);
}

/** Returns the most recently tasted coffees, newest first. */
export function recentCoffees(items: Coffee[], limit: number): Coffee[] {
  if (limit <= 0) return [];
  return items
    .filter((coffee) => coffee.firstTasted)
    .sort((a, b) => (b.firstTasted ?? '').localeCompare(a.firstTasted ?? ''))
    .slice(0, limit);
}

/** The configured "now in the grinder" coffee, or the most recent tasting as a fallback. */
export function nowCoffee(items: Coffee[], slug: string | null): Coffee | null {
  if (slug) {
    const chosen = items.find((coffee) => coffee.slug === slug);
    if (chosen) return chosen;
  }
  return recentCoffees(items, 1)[0] ?? items[0] ?? null;
}

/** Counts the ratings in 0.5-star steps, from 0.5 to 5. */
export function ratingDistribution(items: Coffee[]): RatingBucket[] {
  const buckets = Array.from({ length: 10 }, (_, index) => {
    const rating = (index + 1) / 2;
    return { rating, label: Number.isInteger(rating) ? String(rating) : rating.toFixed(1), count: 0 };
  });
  items.forEach((coffee) => {
    if (coffee.rating === null) return;
    const bucket = buckets[Math.round(coffee.rating * 2) - 1];
    if (bucket) bucket.count += 1;
  });
  return buckets;
}

/** Counts coffees per month for the months leading up to the latest tasting. */
export function tastingTimeline(items: Coffee[], months = 12): TimelineMonth[] {
  const dates = items
    .map((coffee) => coffee.firstTasted)
    .filter((date): date is string => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date));
  if (!dates.length) return [];
  const latest = dates.sort()[dates.length - 1];
  const [latestYear, latestMonth] = latest.slice(0, 7).split('-').map(Number);
  const counts = new Map<string, Coffee[]>();
  items.forEach((coffee) => {
    if (!coffee.firstTasted || !/^\d{4}-\d{2}-\d{2}$/.test(coffee.firstTasted)) return;
    const key = coffee.firstTasted.slice(0, 7);
    const month = counts.get(key);
    if (month) month.push(coffee);
    else counts.set(key, [coffee]);
  });

  return Array.from({ length: months }, (_, index) => {
    const date = new Date(Date.UTC(latestYear, latestMonth - months + index, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    const monthItems = counts.get(key) ?? [];
    const rated = monthItems.filter((coffee) => coffee.rating !== null);
    return {
      key,
      label: new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date),
      count: monthItems.length,
      averageRating: rated.length ? rated.reduce((sum, coffee) => sum + coffee.rating!, 0) / rated.length : null
    };
  });
}
