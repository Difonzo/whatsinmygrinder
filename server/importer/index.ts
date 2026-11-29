import type { CoffeeData } from '../../src/lib/types';
import { parseJsonLd, parseMeta, parseTables } from './html';
import { fetchExternal } from './http';
import { buildCoffeeData } from './build';
import { shopifyJsonUrl, type ShopifyProduct } from './shopify';
import { ImportError } from './errors';

export async function importProductFromUrl(input: string): Promise<CoffeeData> {
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new ImportError('Enter a valid URL.');
  }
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
