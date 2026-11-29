export interface ShopifyProduct {
  title?: string;
  vendor?: string;
  body_html?: string;
  tags?: string[] | string;
  variants?: { price?: number; grams?: number; title?: string }[];
}

export function shopifyJsonUrl(url: URL): URL | null {
  const match = url.pathname.match(/\/products\/([^/?#]+)/i);
  return match ? new URL(`/products/${match[1]}.js`, url.origin) : null;
}

export function normalizeTags(tags: ShopifyProduct['tags']): string[] {
  return Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',').map((tag) => tag.trim()) : [];
}
