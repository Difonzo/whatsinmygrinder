import { normalizeCoffeeData, type CoffeeData } from './types';

/**
 * Merges imported product data into the current draft without destroying
 * fields the importer cannot know about (rating, notes, dates, brews).
 */
export function mergeImportedCoffee(existing: CoffeeData, imported: CoffeeData): CoffeeData {
  return normalizeCoffeeData({
    ...existing,
    name: imported.name ?? existing.name,
    description: imported.description ?? existing.description,
    roastery: imported.roastery ?? existing.roastery,
    producer: imported.producer ?? existing.producer,
    origin: imported.origin ?? existing.origin,
    region: imported.region ?? existing.region,
    variety: imported.variety ?? existing.variety,
    process: imported.process ?? existing.process,
    roast: imported.roast ?? existing.roast,
    brewMethod: imported.brewMethod ?? existing.brewMethod,
    packageNotes: imported.packageNotes.length ? imported.packageNotes : existing.packageNotes,
    decaf: existing.decaf || imported.decaf,
    price: imported.price ?? existing.price,
    weightG: imported.weightG ?? existing.weightG,
    link: imported.link ?? existing.link
  });
}
