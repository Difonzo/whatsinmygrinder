export interface Brew {
  date: string | null;
  method: string | null;
  doseG: number | null;
  yieldG: number | null;
  timeS: number | null;
  tempC: number | null;
  grind: string | null;
  notes: string | null;
}

export interface CoffeeData {
  name: string | null;
  description: string | null;
  roastery: string | null;
  producer: string | null;
  origin: string | null;
  region: string | null;
  variety: string | null;
  process: string | null;
  roast: 'light' | 'medium' | 'dark' | null;
  brewMethod: 'filter' | 'espresso' | 'omni' | null;
  packageNotes: string[];
  myNotes: string | null;
  rating: number | null;
  decaf: boolean;
  firstTasted: string | null;
  price: number | null;
  weightG: number | null;
  link: string | null;
  brews: Brew[];
}

export interface Coffee extends CoffeeData {
  slug: string;
}

export const coffeeKeys: (keyof CoffeeData)[] = [
  'name',
  'description',
  'roastery',
  'producer',
  'origin',
  'region',
  'variety',
  'process',
  'roast',
  'brewMethod',
  'packageNotes',
  'myNotes',
  'rating',
  'decaf',
  'firstTasted',
  'price',
  'weightG',
  'link',
  'brews'
];

const ROASTS = ['light', 'medium', 'dark'] as const;
const BREW_METHODS = ['filter', 'espresso', 'omni'] as const;

export function emptyCoffee(): CoffeeData {
  return {
    name: null,
    description: null,
    roastery: null,
    producer: null,
    origin: null,
    region: null,
    variety: null,
    process: null,
    roast: null,
    brewMethod: null,
    packageNotes: [],
    myNotes: null,
    rating: null,
    decaf: false,
    firstTasted: null,
    price: null,
    weightG: null,
    link: null,
    brews: []
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text ? text : null;
}

function asNumber(value: unknown): number | null {
  const number = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN;
  return Number.isFinite(number) ? number : null;
}

function asNonNegative(value: unknown): number | null {
  const number = asNumber(value);
  return number !== null && number >= 0 ? number : null;
}

function asRating(value: unknown): number | null {
  const number = asNumber(value);
  return number === null ? null : Math.min(5, Math.max(0, number));
}

function asOption<T extends string>(value: unknown, options: readonly T[]): T | null {
  if (typeof value !== 'string') return null;
  const text = value.trim().toLowerCase();
  return (options as readonly string[]).includes(text) ? (text as T) : null;
}

function asLink(value: unknown): string | null {
  const text = asText(value);
  return text && /^https?:\/\//i.test(text) ? text : null;
}

function asNotes(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(asText).filter((note): note is string => note !== null);
  }
  const text = asText(value);
  return text
    ? text
        .split(',')
        .map((note) => note.trim())
        .filter(Boolean)
    : [];
}

function asBrew(value: unknown): Brew | null {
  if (!isRecord(value)) return null;
  return {
    date: asText(value.date),
    method: asText(value.method),
    doseG: asNonNegative(value.doseG),
    yieldG: asNonNegative(value.yieldG),
    timeS: asNonNegative(value.timeS),
    tempC: asNonNegative(value.tempC),
    grind: asText(value.grind),
    notes: asText(value.notes)
  };
}

function asBrews(value: unknown): Brew[] {
  return Array.isArray(value) ? value.map(asBrew).filter((brew): brew is Brew => brew !== null) : [];
}

export function orderCoffeeData(data: CoffeeData): CoffeeData {
  return Object.fromEntries(coffeeKeys.map((key) => [key, data[key]])) as unknown as CoffeeData;
}

/**
 * Turns an untrusted record (JSON file, editor panel, local API) into a complete
 * CoffeeData object, so views can rely on every field having the right type.
 */
export function normalizeCoffeeData(value: unknown): CoffeeData {
  const source: Record<string, unknown> = isRecord(value) ? value : {};
  return orderCoffeeData({
    name: asText(source.name),
    description: asText(source.description),
    roastery: asText(source.roastery),
    producer: asText(source.producer),
    origin: asText(source.origin),
    region: asText(source.region),
    variety: asText(source.variety),
    process: asText(source.process),
    roast: asOption(source.roast, ROASTS),
    brewMethod: asOption(source.brewMethod, BREW_METHODS),
    packageNotes: asNotes(source.packageNotes),
    myNotes: asText(source.myNotes),
    rating: asRating(source.rating),
    decaf: source.decaf === true,
    firstTasted: asText(source.firstTasted),
    price: asNonNegative(source.price),
    weightG: asNonNegative(source.weightG),
    link: asLink(source.link),
    brews: asBrews(source.brews)
  });
}

export function normalizeCoffee(value: unknown, slug: string): Coffee {
  return { ...normalizeCoffeeData(value), slug };
}
