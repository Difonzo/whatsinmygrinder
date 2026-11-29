import { normalizeCoffee, type Coffee } from './types';

const records = import.meta.glob<unknown>('../../data/coffees/*.json', {
  eager: true,
  import: 'default'
});

export const coffees: Coffee[] = Object.entries(records)
  .map(([path, data]) =>
    normalizeCoffee(
      data,
      path
        .split('/')
        .pop()!
        .replace(/\.json$/, '')
    )
  )
  .sort((a, b) => a.slug.localeCompare(b.slug));

export { dateLabel, display, durationLabel, splitOrigins, titleCase } from './format';
