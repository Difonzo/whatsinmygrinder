import { clean } from './html';

const COUNTRY_ALIASES: [string, string[]][] = [
  ['Ethiopia', ['ethiopia', 'etiopia']],
  ['Kenya', ['kenya']],
  ['Colombia', ['colombia']],
  ['Brazil', ['brazil', 'brasile']],
  ['Guatemala', ['guatemala']],
  ['Honduras', ['honduras']],
  ['Costa Rica', ['costa rica']],
  ['Panama', ['panama', 'panamá']],
  ['Peru', ['peru', 'perù']],
  ['Bolivia', ['bolivia']],
  ['Ecuador', ['ecuador']],
  ['El Salvador', ['el salvador']],
  ['Nicaragua', ['nicaragua']],
  ['Mexico', ['mexico', 'messico']],
  ['Rwanda', ['rwanda']],
  ['Burundi', ['burundi']],
  ['Uganda', ['uganda']],
  ['Tanzania', ['tanzania']],
  ['Indonesia', ['indonesia']],
  ['India', ['india']],
  ['Vietnam', ['vietnam']],
  ['Yemen', ['yemen']],
  ['Taiwan', ['taiwan']],
  ['China', ['china', 'cina']],
  ['Thailand', ['thailand', 'thailandia']],
  ['Myanmar', ['myanmar']],
  ['Papua New Guinea', ['papua new guinea']],
  ['Dominican Republic', ['dominican republic']],
  ['Jamaica', ['jamaica']],
  ['Haiti', ['haiti']],
  ['Venezuela', ['venezuela']],
  ['Malawi', ['malawi']],
  ['Zambia', ['zambia']],
  ['Zimbabwe', ['zimbabwe']],
  ['Cameroon', ['cameroon']],
  ['DR Congo', ['dr congo', 'democratic republic of the congo']]
];

export function detectProcess(text: string): string | null {
  const value = text.toLowerCase();
  if (value.includes('double fermented') && value.includes('washed')) return 'double fermented washed';
  if (value.includes('anaerobic') && value.includes('natural')) return 'anaerobic natural';
  if (value.includes('anaerobic')) return 'anaerobic';
  if (value.includes('washed')) return 'washed';
  if (value.includes('natural')) return 'natural';
  if (value.includes('honey')) return 'honey';
  if (value.includes('experimental')) return 'experimental';
  if (value.includes('carbonic')) return 'carbonic maceration';
  return null;
}

export function detectCountry(text: string): string | null {
  const haystack = text.toLowerCase();
  return (
    COUNTRY_ALIASES.find(([, aliases]) =>
      aliases.some((alias) => new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(haystack))
    )?.[0] ?? null
  );
}

export function normalizeProcess(value: string): string | null {
  return detectProcess(value) ?? (clean(value).toLowerCase() || null);
}

export function detectRoast(value: string): 'light' | 'medium' | 'dark' | null {
  const text = value.toLowerCase();
  if (!text) return null;
  if (text.includes('light')) return 'light';
  if (text.includes('medium')) return 'medium';
  if (text.includes('dark')) return 'dark';
  return null;
}

export function detectBrewMethod(value: string): 'filter' | 'espresso' | 'omni' | null {
  const text = value.toLowerCase();
  if (!text) return null;
  if (text.includes('omni')) return 'omni';
  const filter = /filter|pour[- ]?over|v60|aeropress|batch brew/.test(text);
  const espresso = /espresso|moka|portafilter/.test(text);
  if (filter && espresso) return 'omni';
  if (filter) return 'filter';
  if (espresso) return 'espresso';
  return null;
}

export function detectDecaf(value: string): boolean {
  return /decaf|no-caf|decaffeinated|caffeine[\s-]*free/i.test(value);
}

export function splitNotes(value: string): string[] {
  return value
    .split(/[,;·|]/)
    .map((note) => clean(note).replace(/^(?:e|and)\s+/i, ''))
    .filter(Boolean)
    .slice(0, 12);
}

export function parseNotes(fields: Record<string, string>, tags: string[], description: string | null): string[] {
  const fromFields =
    fields['flavour profile'] ||
    fields['flavor profile'] ||
    fields['tasting notes'] ||
    fields['flavour notes'] ||
    fields['flavor notes'] ||
    fields['note di degustazione'] ||
    fields['gusto'];
  if (fromFields) return splitNotes(fromFields);

  const tagged = tags
    .map((tag) => tag.match(/^(?:tasting notes?|flavour notes?|flavor notes?|notes?|flavour|flavor)\s*[:\-–]\s*(.+)$/i)?.[1] ?? '')
    .filter(Boolean);
  if (tagged.length) return splitNotes(tagged.join(', '));

  const match = description?.match(
    /(?:tasting notes?|flavour notes?|flavor notes?|note di degustazione|flavour profile|flavor profile)\s*[:\-–]\s*([^\n.]{3,220})/i
  );
  return match ? splitNotes(match[1]) : [];
}

export function extractWeight(...values: (string | number | null | undefined)[]): number | null {
  for (const value of values) {
    if (value === null || value === undefined) continue;
    if (typeof value === 'number' && value > 0) return value;
    const match = String(value).match(/\b(\d{2,4})\s*g\b/i);
    if (match) return Number(match[1]);
  }
  return null;
}

export function commonWeightFromHtml(html: string): number | null {
  const counts = new Map<number, number>();
  for (const match of html.matchAll(/\b(\d{2,4})\s*g\b/gi)) {
    const weight = Number(match[1]);
    if (weight >= 100 && weight <= 2000) counts.set(weight, (counts.get(weight) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export function cleanProductName(value: string, country: string | null, brand: string): string {
  let name = clean(value)
    .replace(/\s*\((?:250|300|500|1000|1\s*kg|\d{2,4}\s*g)\)\s*$/i, '')
    .replace(/\s*[-–—]?\s*\d{2,4}\s*g\s*$/i, '')
    .replace(/\s*[-–—|]\s*(?:filter|espresso|omni)\s*$/i, '')
    .trim();
  if (brand && name.toLowerCase().startsWith(brand.toLowerCase())) {
    name = name
      .slice(brand.length)
      .replace(/^[\s|:–—-]+/, '')
      .trim();
  }
  if (country && name.toLowerCase().startsWith(country.toLowerCase())) {
    name = name
      .slice(country.length)
      .replace(/^[\s|:–—-]+/, '')
      .trim();
  }
  if (name && name === name.toUpperCase()) {
    name = name.toLowerCase().replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
  }
  return name;
}
