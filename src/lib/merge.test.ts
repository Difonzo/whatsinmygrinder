import { describe, expect, it } from 'vitest';
import { mergeImportedCoffee } from './merge';
import { emptyCoffee, type CoffeeData } from './types';

function draft(overrides: Partial<CoffeeData> = {}): CoffeeData {
  return { ...emptyCoffee(), ...overrides };
}

describe('mergeImportedCoffee', () => {
  it('keeps rating, notes, tasting date and brews from the draft', () => {
    const existing = draft({
      rating: 4.5,
      myNotes: 'Balanced and sweet.',
      firstTasted: '2026-01-01',
      brews: [
        {
          date: '2026-01-01',
          method: 'V60',
          doseG: 15,
          yieldG: 250,
          timeS: 150,
          tempC: 94,
          grind: 'medium',
          notes: 'good'
        }
      ],
      price: 10,
      link: 'https://shop.example/old',
      producer: 'Finca Vieja'
    });
    const imported = draft({ origin: 'Colombia', roastery: 'ACME' });

    const merged = mergeImportedCoffee(existing, imported);

    expect(merged.rating).toBe(4.5);
    expect(merged.myNotes).toBe('Balanced and sweet.');
    expect(merged.firstTasted).toBe('2026-01-01');
    expect(merged.brews).toHaveLength(1);
    expect(merged.price).toBe(10);
    expect(merged.link).toBe('https://shop.example/old');
    expect(merged.origin).toBe('Colombia');
    expect(merged.roastery).toBe('ACME');
    expect(merged.producer).toBe('Finca Vieja');
  });

  it('keeps existing data when the importer returns empty fields', () => {
    const existing = draft({ name: 'Old name', packageNotes: ['honey'], decaf: true, weightG: 250, producer: 'Finca Vieja' });
    const imported = draft();

    const merged = mergeImportedCoffee(existing, imported);

    expect(merged.name).toBe('Old name');
    expect(merged.packageNotes).toEqual(['honey']);
    expect(merged.decaf).toBe(true);
    expect(merged.weightG).toBe(250);
    expect(merged.producer).toBe('Finca Vieja');
  });

  it('lets non-empty imported fields win', () => {
    const existing = draft({ name: 'Old name', packageNotes: ['honey'], decaf: false, producer: 'Finca Vieja' });
    const imported = draft({ name: 'New name', packageNotes: ['chocolate', 'citrus'], decaf: true, producer: 'Finca Nueva' });

    const merged = mergeImportedCoffee(existing, imported);

    expect(merged.name).toBe('New name');
    expect(merged.packageNotes).toEqual(['chocolate', 'citrus']);
    expect(merged.decaf).toBe(true);
    expect(merged.producer).toBe('Finca Nueva');
  });
});
