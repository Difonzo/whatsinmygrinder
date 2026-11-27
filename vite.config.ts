import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const keys = [
  'name', 'roastery', 'origin', 'region', 'variety', 'process', 'roast',
  'brewMethod', 'packageNotes', 'myNotes', 'rating', 'decaf', 'firstTasted',
  'price', 'weightG', 'link', 'brews'
];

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
    if (body.length > 1_000_000) throw new Error('Richiesta troppo grande.');
  }
  return JSON.parse(body);
}

function localEditorPlugin(): Plugin {
  return {
    name: 'local-coffee-editor',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith('/__local/')) return next();
        if (req.method !== 'POST') return send(res, 405, { error: 'Metodo non consentito.' });

        try {
          const payload = await readBody(req);
          if (url.startsWith('/__local/coffees')) {
            const { slug, data } = payload ?? {};
            if (!safeSlug(slug) || !data || typeof data !== 'object' || Array.isArray(data)) {
              return send(res, 400, { error: 'Slug o dati non validi.' });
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

          if (url.startsWith('/__local/import-kofio')) {
            const input = String(payload?.url ?? '');
            let parsed: URL;
            try { parsed = new URL(input); } catch { return send(res, 400, { error: 'Inserisci un URL valido.' }); }
            if (parsed.protocol !== 'https:' || !['kofio.co', 'www.kofio.co'].includes(parsed.hostname)) {
              return send(res, 400, { error: 'L’importazione è consentita solo da kofio.co.' });
            }
            let target = parsed;
            let response: Response;
            for (let redirect = 0; ; redirect += 1) {
              response = await fetch(target.toString(), {
                headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CoffeeJournal/1.0)' },
                signal: AbortSignal.timeout(15000),
                redirect: 'manual'
              });
              if (response.status < 300 || response.status >= 400) break;
              const location = response.headers.get('location');
              if (!location || redirect >= 3) return send(res, 502, { error: 'Reindirizzamento Kofio non valido.' });
              target = new URL(location, target);
              if (target.protocol !== 'https:' || !['kofio.co', 'www.kofio.co'].includes(target.hostname)) {
                return send(res, 400, { error: 'Kofio ha reindirizzato a un dominio non consentito.' });
              }
            }
            if (!response.ok) return send(res, 502, { error: `Kofio ha risposto ${response.status}.` });
            const html = await response.text();
            return send(res, 200, { data: parseKofio(html, parsed.toString()) });
          }
          return send(res, 404, { error: 'Endpoint non trovato.' });
        } catch (error) {
          return send(res, 500, { error: error instanceof Error ? error.message : 'Errore interno.' });
        }
      });
    }
  };
}

function clean(value: string): string {
  return value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/\s+/g, ' ').trim();
}

function parseKofio(html: string, link: string) {
  const text = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '').trim();
  const heading = clean(text);
  const fields: Record<string, string> = {};
  for (const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => clean(cell[1]));
    if (cells.length >= 2) fields[cells[0].replace(/:$/, '').toLowerCase()] = cells.slice(1).join(' ');
  }
  const get = (...labels: string[]) => {
    const key = Object.keys(fields).find((candidate) => labels.includes(candidate));
    return key ? fields[key] : '';
  };
  const origin = get('coffee origin', 'origin');
  let name = heading.replace(new RegExp(`^${origin}\\s*`, 'i'), '');
  name = name.replace(/^(coffee\s*)/i, '').replace(/\b\w+/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());
  const roastText = get('roast level').toLowerCase();
  const roast = roastText.includes('light') ? 'light' : roastText.includes('medium') ? 'medium' : roastText.includes('dark') ? 'dark' : null;
  const roastType = get('roast type').toLowerCase();
  const brewMethod = roastType.startsWith('filter') ? 'filter' : roastType.startsWith('espresso') ? 'espresso' : roastType.startsWith('omni') ? 'omni' : null;
  const packageText = get('flavour profile', 'flavor profile');
  const packageNotes = packageText.split(',').map((item) => item.trim()).filter(Boolean);
  const weight = `${heading} ${html}`.match(/\b(\d{2,4})\s*g\b/i);
  const priceText = clean((html.match(/(?:€|EUR)\s?\d+(?:[.,]\d{1,2})?/i)?.[0] ?? '')).replace(/[^\d,.]/g, '').replace(',', '.');
  const decaf = /decaf|no-caf|decaffeinated|caffeine[\s-]*free/i.test(`${heading} ${link} ${Object.values(fields).join(' ')}`);
  return {
    name: name || heading || null,
    roastery: get('roastery').replace(/\bthe naughty dog\b/i, 'The Naughty Dog') || null,
    origin: origin || null,
    region: get('region') || null,
    variety: get('variety') || null,
    process: get('process').toLowerCase() || null,
    roast,
    brewMethod,
    packageNotes,
    myNotes: null,
    rating: null,
    decaf,
    firstTasted: null,
    price: priceText ? Number(priceText) : null,
    weightG: weight ? Number(weight[1]) : null,
    link,
    brews: []
  };
}

export default defineConfig({
  base: './',
  plugins: [svelte(), localEditorPlugin()]
});
