import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { coffeeKeys, normalizeCoffeeData } from './types';

const directory = fileURLToPath(new URL('../../data/coffees/', import.meta.url));
const files = readdirSync(directory)
  .filter((file) => file.endsWith('.json'))
  .sort();

describe('coffee data files', () => {
  it('all follow the canonical schema, including producer', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const record = JSON.parse(readFileSync(`${directory}${file}`, 'utf8'));
      expect(Object.keys(record), file).toEqual([...coffeeKeys]);
      expect(record.producer === null || typeof record.producer === 'string', `${file}: producer must be a string or null`).toBe(true);
      expect(normalizeCoffeeData(record).producer, `${file}: producer must be normalised`).toBe(record.producer);
    }
  });
});
