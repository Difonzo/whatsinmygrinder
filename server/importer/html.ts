import { numberFromPrice } from './values';

export interface JsonLdData {
  name?: string;
  description?: string;
  brand?: string;
  price?: number | null;
  properties: Record<string, string>;
}

export function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return ' ';
      }
    })
    .replace(/&#(\d+);/g, (_, code) => {
      try {
        return String.fromCodePoint(Number(code));
      } catch {
        return ' ';
      }
    })
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&hellip;/gi, '…');
}

export function stripMarkup(value: string, keepLines = false): string {
  let text = value
    .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, keepLines ? '\n' : ' ')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, keepLines ? '\n' : ' ')
    .replace(/<[^>]*>/g, ' ');
  text = decodeEntities(text)
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ');
  return keepLines
    ? text
        .replace(/\n\s+/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    : text.trim();
}

export function clean(value: string): string {
  return stripMarkup(value).replace(/\s+/g, ' ').trim();
}

export function readAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attrs;
}

export function parseMeta(html: string): Record<string, string> {
  const meta: Record<string, string> = {};
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = readAttributes(match[0]);
    const name = (attrs.property || attrs.name || attrs.itemprop)?.toLowerCase();
    if (name && attrs.content) meta[name] = attrs.content;
  }
  return meta;
}

export function textValue(value: any): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return clean(String(value));
  if (Array.isArray(value)) {
    for (const item of value) {
      const text = textValue(item);
      if (text) return text;
    }
    return '';
  }
  if (typeof value === 'object') {
    return textValue(value.name ?? value['@value'] ?? value.url ?? '');
  }
  return '';
}

export function parseJsonLd(html: string): JsonLdData {
  const products: any[] = [];
  const seen = new WeakSet<object>();
  const walk = (value: any) => {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    const type = Array.isArray(value['@type']) ? value['@type'].join(' ') : String(value['@type'] ?? '');
    if (/\bProduct(?:Group)?\b/i.test(type)) products.push(value);
    Object.values(value).forEach(walk);
  };
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      walk(JSON.parse(match[1].trim()));
    } catch {
      /* JSON-LD non valido */
    }
  }
  const score = (candidate: any) => {
    const type = Array.isArray(candidate['@type']) ? candidate['@type'].join(' ') : String(candidate['@type'] ?? '');
    const name = textValue(candidate.name);
    const brand = textValue(candidate.brand);
    return (
      (/\bProductGroup\b/i.test(type) ? 6 : 0) +
      (name && name.toLowerCase() !== brand.toLowerCase() ? 4 : 0) +
      (candidate.offers ? 2 : 0) +
      (candidate.hasVariant ? 2 : 0) +
      (textValue(candidate.description).length >= 80 ? 1 : 0)
    );
  };
  products.sort((a, b) => score(b) - score(a));
  const product = products[0];
  if (!product) return { properties: {} };
  const properties: Record<string, string> = {};
  const addProperty = (name: unknown, value: unknown) => {
    if (typeof name !== 'string' || value === undefined || value === null) return;
    const text = typeof value === 'object' ? textValue(value) : clean(String(value));
    if (text) properties[clean(name).toLowerCase()] = text;
  };
  const additional = Array.isArray(product.additionalProperty) ? product.additionalProperty : [product.additionalProperty];
  additional.filter(Boolean).forEach((property: any) => {
    if (property && typeof property === 'object') addProperty(property.name, property.value);
  });
  const variants = product.hasVariant ? [product.hasVariant].flat(3) : [];
  const variant = variants.find((candidate: any) => candidate?.offers) ?? {};
  const offers = Array.isArray(product.offers) ? product.offers[0] : (product.offers ?? variant.offers);
  const description = textValue(product.description) || textValue(variant.description);
  return {
    name: textValue(product.name) || undefined,
    description: description || undefined,
    brand: textValue(product.brand) || undefined,
    price: numberFromPrice(offers?.price),
    properties
  };
}

export function parseTables(html: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => clean(cell[1])).filter(Boolean);
    if (cells.length >= 2) {
      const label = cells[0].replace(/:$/, '').trim();
      let value = cells.slice(1).join(' ').trim();
      if (value.toLowerCase().startsWith(label.toLowerCase())) {
        value = value
          .slice(label.length)
          .replace(/^[\s:–—-]+/, '')
          .trim();
      }
      if (label && value) fields[label.toLowerCase()] = value;
    }
  }
  for (const match of html.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/gi)) {
    const label = clean(match[1]).replace(/:$/, '').toLowerCase();
    const value = clean(match[2]);
    if (label && value) fields[label] = value;
  }
  return fields;
}

export function tagValue(tags: string[], ...prefixes: string[]): string {
  for (const tag of tags) {
    const lower = tag.toLowerCase();
    for (const prefix of prefixes) {
      if (lower.startsWith(prefix)) return clean(tag.slice(prefix.length).replace(/[_]+/g, ' ')).trim();
    }
  }
  return '';
}
