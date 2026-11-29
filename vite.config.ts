import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { mkdir, writeFile } from 'node:fs/promises';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const keys = [
  'name', 'description', 'roastery', 'origin', 'region', 'variety', 'process', 'roast',
  'brewMethod', 'packageNotes', 'myNotes', 'rating', 'decaf', 'firstTasted',
  'price', 'weightG', 'link', 'brews'
];
const MAX_PAGE_SIZE = 4_000_000;
const MAX_DESCRIPTION_SIZE = 4_000;
const USER_AGENT = 'Mozilla/5.0 (compatible; Whatsinmygrinder/1.0)';

class ImportError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function safeSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9-]+$/.test(value);
}

function send(res: any, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function readBody(req: any): Promise<any> {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 1_000_000) throw new ImportError('Request too large.', 413);
  }
  return JSON.parse(body);
}

function stripBrackets(hostname: string): string {
  return hostname.replace(/^\[|\]$/g, '');
}

function isPrivateAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) {
    const [a, b, c] = address.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19)) ||
      (a === 192 && b === 0 && c === 0) ||
      (a === 192 && b === 0 && c === 2) ||
      (a === 198 && b === 51 && c === 100) ||
      (a === 203 && b === 0 && c === 113);
  }
  if (version === 6) {
    const value = address.toLowerCase();
    return value === '::' || value === '::1' || value.startsWith('fc') ||
      value.startsWith('fd') || value.startsWith('fe8') || value.startsWith('fe9') ||
      value.startsWith('fea') || value.startsWith('feb') || value.startsWith('ff') ||
      value.startsWith('2001:db8') || value.startsWith('::ffff:');
  }
  return false;
}

async function assertPublicUrl(url: URL) {
  if (url.protocol !== 'https:') throw new ImportError('Only HTTPS URLs are supported.');
  const host = stripBrackets(url.hostname).toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') ||
    host.endsWith('.internal') || host.endsWith('.home') || host.endsWith('.lan') || host.endsWith('.test')) {
    throw new ImportError('This address is not public.');
  }
  if (isIP(host)) {
    if (isPrivateAddress(host)) throw new ImportError('This address is not public.');
    return;
  }
  let addresses;
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new ImportError('The domain cannot be reached.', 502);
  }
  if (!addresses.length || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new ImportError('This address is not public.');
  }
}

async function fetchExternal(url: URL): Promise<{ text: string; finalUrl: string }> {
  let current = url;
  for (let redirect = 0; redirect <= 5; redirect += 1) {
    await assertPublicUrl(current);
    let response: Response;
    try {
      response = await fetch(current, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
          'Accept-Language': 'it-IT,it;q=0.9,en;q=0.7'
        },
        redirect: 'manual',
        signal: AbortSignal.timeout(15_000)
      });
    } catch {
      throw new ImportError('Could not reach the page.', 502);
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || redirect === 5) throw new ImportError('Invalid redirect.', 502);
      current = new URL(location, current);
      continue;
    }
    if (!response.ok) {
      throw new ImportError(`The page returned ${response.status}.`, 502);
    }
    let text = await response.text();
    if (text.length > MAX_PAGE_SIZE) text = text.slice(0, MAX_PAGE_SIZE);
    return { text, finalUrl: current.toString() };
  }
  throw new ImportError('Invalid redirect.', 502);
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try { return String.fromCodePoint(parseInt(hex, 16)); } catch { return ' '; }
    })
    .replace(/&#(\d+);/g, (_, code) => {
      try { return String.fromCodePoint(Number(code)); } catch { return ' '; }
    })
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&hellip;/gi, '…');
}

function stripMarkup(value: string, keepLines = false): string {
  let text = value
    .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, keepLines ? '\n' : ' ')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, keepLines ? '\n' : ' ')
    .replace(/<[^>]*>/g, ' ');
  text = decodeEntities(text).replace(/\r/g, '').replace(/[ \t]+/g, ' ');
  return keepLines ? text.replace(/\n\s+/g, '\n').replace(/\n{3,}/g, '\n\n').trim() : text.trim();
}

function clean(value: string): string {
  return stripMarkup(value).replace(/\s+/g, ' ').trim();
}

function readAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attrs;
}

function parseMeta(html: string): Record<string, string> {
  const meta: Record<string, string> = {};
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = readAttributes(match[0]);
    const name = (attrs.property || attrs.name || attrs.itemprop)?.toLowerCase();
    if (name && attrs.content) meta[name] = attrs.content;
  }
  return meta;
}

function parseJsonLd(html: string): {
  name?: string;
  description?: string;
  brand?: string;
  price?: number | null;
  properties: Record<string, string>;
} {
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
    try { walk(JSON.parse(match[1].trim())); } catch { /* JSON-LD non valido */ }
  }
  const score = (candidate: any) => {
    const type = Array.isArray(candidate['@type']) ? candidate['@type'].join(' ') : String(candidate['@type'] ?? '');
    const name = textValue(candidate.name);
    const brand = textValue(candidate.brand);
    return (/\bProductGroup\b/i.test(type) ? 6 : 0) +
      (name && name.toLowerCase() !== brand.toLowerCase() ? 4 : 0) +
      (candidate.offers ? 2 : 0) +
      (candidate.hasVariant ? 2 : 0) +
      (textValue(candidate.description).length >= 80 ? 1 : 0);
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
  const offers = Array.isArray(product.offers) ? product.offers[0] : product.offers ?? variant.offers;
  const description = textValue(product.description) || textValue(variant.description);
  return {
    name: textValue(product.name) || undefined,
    description: description || undefined,
    brand: textValue(product.brand) || undefined,
    price: numberFromPrice(offers?.price),
    properties
  };
}

function textValue(value: any): string {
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

function parseTables(html: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)]
      .map((cell) => clean(cell[1]))
      .filter(Boolean);
    if (cells.length >= 2) {
      const label = cells[0].replace(/:$/, '').trim();
      let value = cells.slice(1).join(' ').trim();
      if (value.toLowerCase().startsWith(label.toLowerCase())) {
        value = value.slice(label.length).replace(/^[\s:–—-]+/, '').trim();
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

function tagValue(tags: string[], ...prefixes: string[]): string {
  for (const tag of tags) {
    const lower = tag.toLowerCase();
    for (const prefix of prefixes) {
      if (lower.startsWith(prefix)) return clean(tag.slice(prefix.length).replace(/[_]+/g, ' ')).trim();
    }
  }
  return '';
}

function titleWords(value: string): string {
  return value.replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
}

function detectProcess(text: string): string | null {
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

function pick(fields: Record<string, string>, ...aliases: string[]): string {
  for (const alias of aliases) {
    if (fields[alias]) return fields[alias];
  }
  return '';
}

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

function detectCountry(text: string): string | null {
  const haystack = text.toLowerCase();
  return COUNTRY_ALIASES.find(([, aliases]) =>
    aliases.some((alias) => new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(haystack))
  )?.[0] ?? null;
}

function normalizeProcess(value: string): string | null {
  return detectProcess(value) ?? (clean(value).toLowerCase() || null);
}

function detectRoast(value: string): 'light' | 'medium' | 'dark' | null {
  const text = value.toLowerCase();
  if (!text) return null;
  if (text.includes('light')) return 'light';
  if (text.includes('medium')) return 'medium';
  if (text.includes('dark')) return 'dark';
  return null;
}

function detectBrewMethod(value: string): 'filter' | 'espresso' | 'omni' | null {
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

function detectDecaf(value: string): boolean {
  return /decaf|no-caf|decaffeinated|caffeine[\s-]*free/i.test(value);
}

function splitNotes(value: string): string[] {
  return value
    .split(/[,;·|]/)
    .map((note) => clean(note).replace(/^(?:e|and)\s+/i, ''))
    .filter(Boolean)
    .slice(0, 12);
}

function parseNotes(fields: Record<string, string>, tags: string[], description: string | null): string[] {
  const fromFields = pick(fields, 'flavour profile', 'flavor profile', 'tasting notes', 'flavour notes', 'flavor notes', 'note di degustazione', 'gusto');
  if (fromFields) return splitNotes(fromFields);

  const tagged = tags
    .map((tag) => tag.match(/^(?:tasting notes?|flavour notes?|flavor notes?|notes?|flavour|flavor)\s*[:\-–]\s*(.+)$/i)?.[1] ?? '')
    .filter(Boolean);
  if (tagged.length) return splitNotes(tagged.join(', '));

  const match = description?.match(/(?:tasting notes?|flavour notes?|flavor notes?|note di degustazione|flavour profile|flavor profile)\s*[:\-–]\s*([^\n.]{3,220})/i);
  return match ? splitNotes(match[1]) : [];
}

function numberFromPrice(value: string | number | null | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  if (!value) return null;
  const normalized = String(value).replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.');
  const number = Number.parseFloat(normalized);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function extractWeight(...values: (string | number | null | undefined)[]): number | null {
  for (const value of values) {
    if (value === null || value === undefined) continue;
    if (typeof value === 'number' && value > 0) return value;
    const match = String(value).match(/\b(\d{2,4})\s*g\b/i);
    if (match) return Number(match[1]);
  }
  return null;
}

function commonWeightFromHtml(html: string): number | null {
  const counts = new Map<number, number>();
  for (const match of html.matchAll(/\b(\d{2,4})\s*g\b/gi)) {
    const weight = Number(match[1]);
    if (weight >= 100 && weight <= 2000) counts.set(weight, (counts.get(weight) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

function cleanProductName(value: string, country: string | null, brand: string): string {
  let name = clean(value)
    .replace(/\s*\((?:250|300|500|1000|1\s*kg|\d{2,4}\s*g)\)\s*$/i, '')
    .replace(/\s*[-–—]?\s*\d{2,4}\s*g\s*$/i, '')
    .replace(/\s*[-–—|]\s*(?:filter|espresso|omni)\s*$/i, '')
    .trim();
  if (brand && name.toLowerCase().startsWith(brand.toLowerCase())) {
    name = name.slice(brand.length).replace(/^[\s|:–—-]+/, '').trim();
  }
  if (country && name.toLowerCase().startsWith(country.toLowerCase())) {
    name = name.slice(country.length).replace(/^[\s|:–—-]+/, '').trim();
  }
  if (name && name === name.toUpperCase()) {
    name = name.toLowerCase().replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
  }
  return name;
}

interface ShopifyProduct {
  title?: string;
  vendor?: string;
  body_html?: string;
  tags?: string[] | string;
  variants?: { price?: number; grams?: number; title?: string }[];
}

function shopifyJsonUrl(url: URL): URL | null {
  const match = url.pathname.match(/\/products\/([^/?#]+)/i);
  return match ? new URL(`/products/${match[1]}.js`, url.origin) : null;
}

function normalizeTags(tags: ShopifyProduct['tags']): string[] {
  return Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',').map((tag) => tag.trim()) : [];
}

function buildCoffeeData(html: string, finalUrl: string, meta: Record<string, string>, jsonLd: ReturnType<typeof parseJsonLd>, fields: Record<string, string>, shopify: ShopifyProduct | null) {
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '';
  const pageTitle = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
  const title = clean(firstNonEmpty(h1, jsonLd.name, shopify?.title, meta['og:title'], meta['twitter:title'], pageTitle));
  const tags = normalizeTags(shopify?.tags);
  const brand = clean(firstNonEmpty(
    jsonLd.brand,
    shopify?.vendor,
    pick(fields, 'roastery', 'roaster', 'brand', 'torrefazione', 'torrefattore')
  ));
  const pageText = clean(html);
  const tagOrigin = tagValue(tags, 'cty_', 'origin_', 'country_', 'ori_country_');
  const originField = pick(fields, 'coffee origin', 'origin', 'country of origin', 'country of origin beans', 'coffee bean origin', 'origine', 'provenienza');
  const origin = clean(originField)
    || detectCountry(`${tagOrigin} ${title} ${brand} ${meta.description ?? ''} ${tags.join(' ')}`)
    || (tagOrigin ? titleWords(tagOrigin) : null);
  const tagRegion = tagValue(tags, 'reg_', 'region_');
  const tagVariety = tagValue(tags, 'var_', 'variety_', 'varietal_');
  const region = clean(pick(fields, 'region', 'growing region', 'growing location', 'regione', 'area', 'zone')) || (tagRegion ? titleWords(tagRegion) : null);
  const variety = clean(pick(fields, 'variety', 'varietals', 'varietal', 'botanical variety', 'cultivar', 'varietà')) || (tagVariety ? titleWords(tagVariety) : null);
  const processField = firstNonEmpty(
    pick(fields, 'process', 'processing', 'bean processing', 'processo'),
    tagValue(tags, 'proc_', 'process_'),
    jsonLd.properties.process
  );
  const process = processField ? normalizeProcess(processField) : detectProcess(`${title} ${tags.join(' ')} ${pageText}`);
  const roast = detectRoast(firstNonEmpty(
    pick(fields, 'roast level', 'roast', 'roast degree', 'tostatura', 'roast profile'),
    tagValue(tags, 'roast_'),
    jsonLd.properties['roast level'],
    tags.join(' '),
    title,
    pageText
  ));
  const brewMethod = detectBrewMethod(firstNonEmpty(
    pick(fields, 'roast type', 'brew method', 'brewing method', 'brew', 'metodo', 'suitable for', 'recommended for', 'best for'),
    tagValue(tags, 'meth_', 'brew_', 'brewmethod_'),
    jsonLd.properties.brewMethod,
    tags.join(' '),
    title
  ));
  const metaDescription = clean(meta.description ?? '');
  const jsonDescription = jsonLd.description ? stripMarkup(jsonLd.description, true) : '';
  const shopifyDescription = shopify?.body_html ? stripMarkup(shopify.body_html, true) : '';
  const description = shopifyDescription
    ? shopifyDescription.slice(0, MAX_DESCRIPTION_SIZE)
    : jsonDescription.length >= 80 && (jsonDescription !== metaDescription || jsonDescription.length >= 250)
      ? jsonDescription.slice(0, MAX_DESCRIPTION_SIZE)
      : null;
  const variantGrams = shopify?.variants
    ?.map((variant) => variant.grams)
    .find((grams): grams is number => typeof grams === 'number' && grams > 0);
  const weightG = extractWeight(
    variantGrams,
    tagValue(tags, 'size_', 'weight_'),
    pick(fields, 'weight', 'size', 'packaging', 'contents', 'confezione', 'peso'),
    title,
    shopify?.variants?.map((variant) => variant.title).join(' ')
  ) ?? commonWeightFromHtml(html);
  const shopifyPrice = shopify?.variants
    ?.map((variant) => variant.price)
    .find((price): price is number => typeof price === 'number' && price > 0);
  const price = numberFromPrice(shopifyPrice ? shopifyPrice / 100 : null)
    ?? jsonLd.price
    ?? numberFromPrice(meta['product:price:amount'] ?? meta['og:price:amount'])
    ?? numberFromPrice(pick(fields, 'price', 'prezzo'));
  const decaf = detectDecaf(`${title} ${brand} ${finalUrl} ${tags.join(' ')} ${description ?? ''}`);
  const packageNotes = parseNotes(fields, tags, description);
  const name = cleanProductName(title, detectCountry(title) ?? origin, brand) || null;

  return {
    name,
    description,
    roastery: brand || null,
    origin,
    region,
    variety,
    process,
    roast,
    brewMethod,
    packageNotes,
    myNotes: null,
    rating: null,
    decaf,
    firstTasted: null,
    price,
    weightG,
    link: finalUrl,
    brews: []
  };
}

function firstNonEmpty(...values: (string | null | undefined)[]): string {
  return values.find((value): value is string => typeof value === 'string' && value.trim().length > 0) ?? '';
}

async function importProductFromUrl(input: string) {
  let parsed: URL;
  try { parsed = new URL(input); } catch { throw new ImportError('Enter a valid URL.'); }
  const page = await fetchExternal(parsed);
  const html = page.text;
  if (!/<html|<body|<!doctype|<h1/i.test(html)) {
    throw new ImportError('The page does not look like a product page.', 422);
  }
  const meta = parseMeta(html);
  const jsonLd = parseJsonLd(html);
  const fields = parseTables(html);
  let shopify: ShopifyProduct | null = null;
  const shopifyUrl = shopifyJsonUrl(new URL(page.finalUrl));
  if (shopifyUrl) {
    try {
      const response = await fetchExternal(shopifyUrl);
      const parsedShopify = JSON.parse(response.text);
      if (parsedShopify && typeof parsedShopify.title === 'string') shopify = parsedShopify;
    } catch {
      // La pagina non espone l'endpoint prodotto di Shopify: si usa il parsing HTML.
    }
  }
  return buildCoffeeData(html, page.finalUrl, meta, jsonLd, fields, shopify);
}

function localEditorPlugin(): Plugin {
  return {
    name: 'local-coffee-editor',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith('/__local/')) return next();
        if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });

        try {
          const payload = await readBody(req);
          if (url.startsWith('/__local/coffees')) {
            const { slug, data } = payload ?? {};
            if (!safeSlug(slug) || !data || typeof data !== 'object' || Array.isArray(data)) {
              return send(res, 400, { error: 'Invalid slug or data.' });
            }
            const ordered = Object.fromEntries(keys.map((key) => [key, data[key] ?? null]));
            if (!Array.isArray(ordered.packageNotes)) ordered.packageNotes = [];
            if (!Array.isArray(ordered.brews)) ordered.brews = [];
            ordered.decaf = Boolean(data.decaf);
            const directory = path.resolve(root, 'data', 'coffees');
            await mkdir(directory, { recursive: true });
            await writeFile(path.join(directory, `${slug}.json`), `${JSON.stringify(ordered, null, 2)}\n`, 'utf8');
            return send(res, 200, { ok: true, path: `data/coffees/${slug}.json` });
          }

          if (url.startsWith('/__local/import-product')) {
            const data = await importProductFromUrl(String(payload?.url ?? ''));
            return send(res, 200, { data });
          }
          return send(res, 404, { error: 'Endpoint not found.' });
        } catch (error) {
          const status = error instanceof ImportError ? error.status : 500;
          return send(res, status, { error: error instanceof Error ? error.message : 'Internal error.' });
        }
      });
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [svelte(), localEditorPlugin()]
});
