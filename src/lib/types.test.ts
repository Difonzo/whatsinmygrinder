import { describe, expect, it } from 'vitest';
import { coffeeKeys, emptyCoffee, normalizeCoffee, normalizeCoffeeData } from './types';

describe('normalizeCoffeeData', () => {
  it('returns a complete empty record for missing input', () => {
    expect(normalizeCoffeeData(null)).toEqual(emptyCoffee());
    expect(normalizeCoffeeData('nope')).toEqual(emptyCoffee());
    expect(normalizeCoffeeData([])).toEqual(emptyCoffee());
  });

  it('always exposes the canonical key order', () => {
    expect(Object.keys(normalizeCoffeeData({ unknown: true }))).toEqual([...coffeeKeys]);
  });

  it('coerces and clamps fields instead of crashing the views', () => {
    const data = normalizeCoffeeData({
      name: '  Kieni  ',
      description: 'Line one\nLine two',
      roastery: '  Coffee Collective  ',
      producer: '  Kieni cooperative  ',
      rating: '4.5',
      price: -2,
      weightG: '250',
      roast: 'LIGHT',
      brewMethod: 'v60',
      decaf: 'true',
      packageNotes: 'Chocolate, citrus',
      brews: [{ doseG: '15', timeS: -1, date: '2026-01-01', notes: '  sweet  ' }, null]
    });
    expect(data.name).toBe('Kieni');
    expect(data.description).toBe('Line one\nLine two');
    expect(data.roastery).toBe('Coffee Collective');
    expect(data.producer).toBe('Kieni cooperative');
    expect(data.rating).toBe(4.5);
    expect(data.price).toBeNull();
    expect(data.weightG).toBe(250);
    expect(data.roast).toBe('light');
    expect(data.brewMethod).toBeNull();
    expect(data.decaf).toBe(false);
    expect(data.packageNotes).toEqual(['Chocolate', 'citrus']);
    expect(data.brews).toEqual([
      { date: '2026-01-01', method: null, doseG: 15, yieldG: null, timeS: null, tempC: null, grind: null, notes: 'sweet' }
    ]);
  });

  it('clamps ratings to the 0-5 range', () => {
    expect(normalizeCoffeeData({ rating: 9 }).rating).toBe(5);
    expect(normalizeCoffeeData({ rating: -1 }).rating).toBe(0);
    expect(normalizeCoffeeData({ rating: 'nope' }).rating).toBeNull();
  });

  it('drops unknown keys', () => {
    expect(normalizeCoffeeData({ name: 'X', extra: 'dropped' })).not.toHaveProperty('extra');
  });

  it('keeps only http(s) links', () => {
    expect(normalizeCoffeeData({ link: 'https://example.com/coffee' }).link).toBe('https://example.com/coffee');
    expect(normalizeCoffeeData({ link: 'http://example.com' }).link).toBe('http://example.com');
    expect(normalizeCoffeeData({ link: 'javascript:alert(1)' }).link).toBeNull();
    expect(normalizeCoffeeData({ link: 'www.example.com' }).link).toBeNull();
  });
});

describe('normalizeCoffee', () => {
  it('adds the slug', () => {
    expect(normalizeCoffee({ name: 'Kieni' }, 'kieni')).toEqual({ ...emptyCoffee(), name: 'Kieni', slug: 'kieni' });
  });
});
