import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { coffeeKeys } from '../src/lib/types';
import { isValidSlug } from '../src/lib/slug';
import { ImportError } from './importer/errors';
import { importProductFromUrl } from './importer';

/**
 * Local-only editor API for `npm run dev`.
 *
 * Accepted risk: requests are not authenticated and there is no CSRF token, so
 * a page open in the same browser could write coffee JSON while the dev server
 * is running. The server is bound to localhost and this plugin is only applied
 * in serve mode; the editor is not part of the production build.
 */
const MAX_BODY_SIZE = 1_000_000;

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;
    if (size > MAX_BODY_SIZE) throw new ImportError('Request too large.', 413);
    chunks.push(buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ImportError('Invalid JSON body.', 400);
  }
}

export function localEditorPlugin(root: string): Plugin {
  return {
    name: 'local-coffee-editor',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith('/__local/')) return next();

        try {
          if (url.startsWith('/__local/site') && req.method === 'GET') {
            const data = JSON.parse(await readFile(path.resolve(root, 'data', 'site.json'), 'utf8'));
            return send(res, 200, { ok: true, path: 'data/site.json', data });
          }

          if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });

          const payload = await readBody(req);
          if (url.startsWith('/__local/site')) {
            const { data } = payload ?? {};
            if (!data || typeof data !== 'object' || Array.isArray(data)) {
              return send(res, 400, { error: 'Site configuration must be a JSON object.' });
            }
            const file = path.resolve(root, 'data', 'site.json');
            await mkdir(path.dirname(file), { recursive: true });
            await writeFile(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
            return send(res, 200, { ok: true, path: 'data/site.json' });
          }

          if (url.startsWith('/__local/coffees')) {
            const { slug, data } = payload ?? {};
            if (typeof slug !== 'string' || !isValidSlug(slug) || !data || typeof data !== 'object' || Array.isArray(data)) {
              return send(res, 400, { error: 'Invalid slug or data.' });
            }
            const source = data as Record<string, unknown>;
            const ordered: Record<string, unknown> = Object.fromEntries(coffeeKeys.map((key) => [key, source[key] ?? null]));
            if (!Array.isArray(ordered.packageNotes)) ordered.packageNotes = [];
            if (!Array.isArray(ordered.brews)) ordered.brews = [];
            ordered.decaf = source.decaf === true;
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
