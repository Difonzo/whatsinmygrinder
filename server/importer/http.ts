import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { ImportError } from './errors';

export const MAX_PAGE_SIZE = 4_000_000;

const USER_AGENT = 'Mozilla/5.0 (compatible; Whatsinmygrinder/1.0)';
const MAX_REDIRECTS = 5;

function stripBrackets(hostname: string): string {
  return hostname.replace(/^\[|\]$/g, '');
}

export function isPrivateAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) {
    const [a, b, c] = address.split('.').map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19)) ||
      (a === 192 && b === 0 && c === 0) ||
      (a === 192 && b === 0 && c === 2) ||
      (a === 198 && b === 51 && c === 100) ||
      (a === 203 && b === 0 && c === 113)
    );
  }
  if (version === 6) {
    const value = address.toLowerCase();
    return (
      value === '::' ||
      value === '::1' ||
      value.startsWith('fc') ||
      value.startsWith('fd') ||
      value.startsWith('fe8') ||
      value.startsWith('fe9') ||
      value.startsWith('fea') ||
      value.startsWith('feb') ||
      value.startsWith('ff') ||
      value.startsWith('2001:db8') ||
      value.startsWith('::ffff:')
    );
  }
  return false;
}

// Local-only importer. The DNS lookup happens before each hop; a small
// DNS-rebinding window between lookup and fetch is accepted for this dev tool.
export async function assertPublicUrl(url: URL) {
  if (url.protocol !== 'https:') throw new ImportError('Only HTTPS URLs are supported.');
  const host = stripBrackets(url.hostname).toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home') ||
    host.endsWith('.lan') ||
    host.endsWith('.test')
  ) {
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

async function readPageText(response: Response): Promise<string> {
  const declared = Number(response.headers.get('content-length') ?? Number.NaN);
  if (Number.isFinite(declared) && declared > MAX_PAGE_SIZE) {
    throw new ImportError('The page is too large.', 413);
  }
  if (!response.body) return '';

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      text += decoder.decode(value, { stream: true });
      if (size >= MAX_PAGE_SIZE) {
        await reader.cancel().catch(() => {});
        break;
      }
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

export async function fetchExternal(url: URL): Promise<{ text: string; finalUrl: string }> {
  let current = url;
  for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect += 1) {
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
    } catch (error) {
      if (error instanceof ImportError) throw error;
      throw new ImportError('Could not reach the page.', 502);
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || redirect === MAX_REDIRECTS) throw new ImportError('Invalid redirect.', 502);
      current = new URL(location, current);
      continue;
    }
    if (!response.ok) {
      throw new ImportError(`The page returned ${response.status}.`, 502);
    }
    return { text: await readPageText(response), finalUrl: current.toString() };
  }
  throw new ImportError('Invalid redirect.', 502);
}
