import { describe, expect, it } from 'vitest';
import { clean, decodeEntities, parseJsonLd, parseMeta, parseTables, stripMarkup, tagValue } from './html';

describe('decodeEntities', () => {
  it('decodes numeric, hex and named entities', () => {
    expect(decodeEntities('&amp; &lt; &gt; &#39; &#x1F600;')).toBe("& < > ' 😀");
  });
});

describe('stripMarkup', () => {
  it('removes markup and scripts', () => {
    expect(clean('<p>Hello <strong>world</strong></p><script>alert(1)</script>')).toBe('Hello world');
  });

  it('keeps line breaks when asked', () => {
    expect(stripMarkup('<p>Hello<br>world</p>', true)).toBe('Hello\nworld');
  });
});

describe('parseMeta', () => {
  it('reads property, name and itemprop', () => {
    const html =
      '<meta property="og:title" content="ACME"><meta name="description" content="A &amp; B"><meta itemprop="price" content="12.5">';
    expect(parseMeta(html)).toEqual({
      'og:title': 'ACME',
      description: 'A & B',
      price: '12.5'
    });
  });
});

describe('parseTables', () => {
  it('reads table rows and definition lists', () => {
    const html = `
      <table>
        <tr><th>Origin</th><td>Ethiopia</td></tr>
        <tr><td>Process:</td><td>Washed</td></tr>
      </table>
      <dl><dt>Tasting Notes</dt><dd>Citrus, honey</dd></dl>`;
    expect(parseTables(html)).toEqual({
      origin: 'Ethiopia',
      process: 'Washed',
      'tasting notes': 'Citrus, honey'
    });
  });
});

describe('tagValue', () => {
  it('reads prefixed tags', () => {
    const tags = ['cty_Ethiopia', 'proc_Washed', 'reg_Yirgacheffe'];
    expect(tagValue(tags, 'cty_', 'origin_')).toBe('Ethiopia');
    expect(tagValue(tags, 'reg_')).toBe('Yirgacheffe');
    expect(tagValue(tags, 'missing_')).toBe('');
  });
});

describe('parseJsonLd', () => {
  it('collects product data from a graph', () => {
    const html = `
      <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "BreadcrumbList" },
            {
              "@type": "Product",
              "name": "Kieni",
              "brand": { "name": "Coffee Collective" },
              "description": "A washed Kenyan coffee.",
              "offers": { "@type": "Offer", "price": "12.50" },
              "additionalProperty": [
                { "@type": "PropertyValue", "name": "Process", "value": "Washed" }
              ]
            }
          ]
        }
      </script>`;
    const data = parseJsonLd(html);
    expect(data.name).toBe('Kieni');
    expect(data.brand).toBe('Coffee Collective');
    expect(data.price).toBe(12.5);
    expect(data.properties.process).toBe('Washed');
  });

  it('prefers a ProductGroup over a single Product', () => {
    const html = `
      <script type="application/ld+json">
        [
          { "@type": "Product", "name": "Single", "brand": "ACME", "offers": { "price": "9.00" } },
          {
            "@type": "ProductGroup",
            "name": "Group",
            "brand": "ACME",
            "hasVariant": [{ "offers": { "price": "10.00" } }]
          }
        ]
      </script>`;
    const data = parseJsonLd(html);
    expect(data.name).toBe('Group');
    expect(data.price).toBe(10);
  });

  it('ignores invalid JSON', () => {
    expect(parseJsonLd('<script type="application/ld+json">{nope}</script>')).toEqual({ properties: {} });
  });
});
