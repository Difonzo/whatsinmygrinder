import { describe, expect, it } from 'vitest';
import { buildCoffeeData } from './build';
import type { JsonLdData } from './html';
import type { ShopifyProduct } from './shopify';

describe('buildCoffeeData', () => {
  const html = '<html><body><h1>ACME Colombia Huila 250 g</h1></body></html>';
  const meta = { 'og:title': 'ACME Colombia Huila' };
  const jsonLd: JsonLdData = {
    name: 'ACME Colombia Huila',
    brand: 'ACME',
    description: 'A washed Colombian coffee from the Huila region, roasted for filter.',
    price: 14.5,
    properties: { process: 'Washed', 'roast level': 'Light' }
  };
  const fields = {
    origin: 'Colombia',
    region: 'Huila',
    variety: 'Caturra',
    producer: 'Finca Tamana',
    'tasting notes': 'Chocolate, citrus'
  };
  const shopify: ShopifyProduct = {
    title: 'ACME Colombia Huila',
    vendor: 'ACME',
    tags: ['cty_Colombia', 'proc_Washed', 'size_250g'],
    variants: [{ price: 1500, grams: 250, title: '250 g' }],
    body_html: '<p>Body description from the shop page.</p>'
  };

  it('builds a complete CoffeeData record', () => {
    const coffee = buildCoffeeData(html, 'https://shop.example/products/huila', meta, jsonLd, fields, shopify);
    expect(coffee.name).toBe('Huila');
    expect(coffee.roastery).toBe('ACME');
    expect(coffee.producer).toBe('Finca Tamana');
    expect(coffee.origin).toBe('Colombia');
    expect(coffee.region).toBe('Huila');
    expect(coffee.variety).toBe('Caturra');
    expect(coffee.process).toBe('washed');
    expect(coffee.roast).toBe('light');
    expect(coffee.packageNotes).toEqual(['Chocolate', 'citrus']);
    expect(coffee.description).toBe('Body description from the shop page.');
    expect(coffee.price).toBe(15);
    expect(coffee.weightG).toBe(250);
    expect(coffee.link).toBe('https://shop.example/products/huila');
    expect(coffee.decaf).toBe(false);
  });

  it('never fills fields the editor owns', () => {
    const coffee = buildCoffeeData(html, 'https://shop.example/products/huila', meta, jsonLd, fields, shopify);
    expect(coffee.rating).toBeNull();
    expect(coffee.myNotes).toBeNull();
    expect(coffee.firstTasted).toBeNull();
    expect(coffee.brews).toEqual([]);
  });

  it('works with HTML only, without Shopify data', () => {
    const coffee = buildCoffeeData(html, 'https://shop.example/products/huila', meta, jsonLd, fields, null);
    expect(coffee.weightG).toBe(250);
    expect(coffee.price).toBe(14.5);
    expect(coffee.description).toBeNull();
    expect(coffee.producer).toBe('Finca Tamana');
  });
});
