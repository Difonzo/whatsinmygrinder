import { describe, expect, it } from 'vitest';
import { normalizeCoffee } from './types';
import { buildHomeStats, nowCoffee, rankingCoffees, ratingDistribution, recentCoffees, tastingTimeline } from './home';

const coffees = [
  normalizeCoffee(
    {
      name: 'Alpha',
      rating: 4,
      firstTasted: '2026-01-10',
      roastery: 'Roaster A',
      origin: 'Kenya',
      process: 'washed',
      brewMethod: 'filter',
      decaf: false,
      packageNotes: ['Peach', 'Honey']
    },
    'alpha'
  ),
  normalizeCoffee(
    {
      name: 'Beta',
      rating: 5,
      firstTasted: '2026-03-10',
      roastery: 'Roaster B',
      origin: 'Colombia',
      process: 'natural',
      brewMethod: 'omni',
      decaf: true,
      packageNotes: ['Peach', 'Cocoa']
    },
    'beta'
  ),
  normalizeCoffee(
    { name: 'Gamma', rating: 3, firstTasted: '2025-12-01', roastery: 'Roaster A', origin: 'Colombia', process: 'washed' },
    'gamma'
  )
];

describe('home stats', () => {
  it('keeps the configured order and drops duplicates', () => {
    const stats = buildHomeStats(coffees, ['topNote', 'coffees', 'topNote', 'decaf']);
    expect(stats.map((stat) => stat.id)).toEqual(['topNote', 'coffees', 'decaf']);
  });

  it('builds values and the archive filters each stat links to', () => {
    const stats = buildHomeStats(coffees, ['coffees', 'decaf', 'averageRating', 'topNote', 'filter']);
    expect(stats.map((stat) => stat.value)).toEqual(['3', '1', '4.0', 'Peach', '2']);
    expect(stats[0].filters).toEqual({});
    expect(stats[1].filters).toEqual({ decaf: 'yes' });
    expect(stats[2].filters).toEqual({ sort: 'rating' });
    expect(stats[3].filters).toEqual({ search: 'Peach' });
    expect(stats[4].filters).toEqual({ brewMethod: 'filter,omni' });
  });
});

describe('ranking', () => {
  it('sorts by rating when no slugs are configured', () => {
    expect(rankingCoffees(coffees, [], 10).map((coffee) => coffee.slug)).toEqual(['beta', 'alpha', 'gamma']);
  });

  it('honours a manual order and ignores unknown slugs', () => {
    expect(rankingCoffees(coffees, ['gamma', 'missing', 'alpha'], 10).map((coffee) => coffee.slug)).toEqual(['gamma', 'alpha']);
  });

  it('falls back to the rating order when every slug is unknown', () => {
    expect(rankingCoffees(coffees, ['missing'], 2).map((coffee) => coffee.slug)).toEqual(['beta', 'alpha']);
  });

  it('can hide the ranking with a limit of zero', () => {
    expect(rankingCoffees(coffees, [], 0)).toEqual([]);
  });
});

describe('recent coffees', () => {
  it('returns the newest tastings first and respects the limit', () => {
    expect(recentCoffees(coffees, 2).map((coffee) => coffee.slug)).toEqual(['beta', 'alpha']);
    expect(recentCoffees(coffees, 0)).toEqual([]);
  });
});

describe('now in the grinder', () => {
  it('uses the configured coffee, with the latest tasting as a fallback', () => {
    expect(nowCoffee(coffees, 'alpha')?.slug).toBe('alpha');
    expect(nowCoffee(coffees, 'missing')?.slug).toBe('beta');
    expect(nowCoffee(coffees, null)?.slug).toBe('beta');
  });
});

describe('rating distribution', () => {
  it('counts the ratings in half-star buckets', () => {
    const buckets = ratingDistribution(coffees);
    expect(buckets.map((bucket) => bucket.label)).toEqual(['0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5']);
    expect(buckets.map((bucket) => bucket.count)).toEqual([0, 0, 0, 0, 0, 1, 0, 1, 0, 1]);
  });
});

describe('tasting timeline', () => {
  it('counts the last months leading up to the latest tasting', () => {
    const timeline = tastingTimeline(coffees, 4);
    expect(timeline.map((month) => month.key)).toEqual(['2025-12', '2026-01', '2026-02', '2026-03']);
    expect(timeline.map((month) => month.count)).toEqual([1, 1, 0, 1]);
    expect(timeline.at(-1)?.averageRating).toBe(5);
  });
});
