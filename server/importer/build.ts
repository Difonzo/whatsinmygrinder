import type { CoffeeData } from '../../src/lib/types';
import { clean, stripMarkup, tagValue, type JsonLdData } from './html';
import {
  cleanProductName,
  commonWeightFromHtml,
  detectBrewMethod,
  detectCountry,
  detectDecaf,
  detectProcess,
  detectRoast,
  extractWeight,
  normalizeProcess,
  parseNotes
} from './detect';
import { firstNonEmpty, numberFromPrice, pick, titleWords } from './values';
import { normalizeTags, type ShopifyProduct } from './shopify';

const MAX_DESCRIPTION_SIZE = 4_000;

export function buildCoffeeData(
  html: string,
  finalUrl: string,
  meta: Record<string, string>,
  jsonLd: JsonLdData,
  fields: Record<string, string>,
  shopify: ShopifyProduct | null
): CoffeeData {
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '';
  const pageTitle = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
  const title = clean(firstNonEmpty(h1, jsonLd.name, shopify?.title, meta['og:title'], meta['twitter:title'], pageTitle));
  const tags = normalizeTags(shopify?.tags);
  const brand = clean(
    firstNonEmpty(jsonLd.brand, shopify?.vendor, pick(fields, 'roastery', 'roaster', 'brand', 'torrefazione', 'torrefattore'))
  );
  const producer = clean(
    firstNonEmpty(
      pick(
        fields,
        'producer',
        'producer name',
        'farmer',
        'farmer name',
        'farm',
        'farm name',
        'grower',
        'finca',
        'produttore',
        'agricoltore',
        'azienda agricola'
      ),
      tagValue(tags, 'producer_', 'farmer_', 'farm_'),
      jsonLd.properties.producer,
      jsonLd.properties['producer name'],
      jsonLd.properties.farmer,
      jsonLd.properties.farm
    )
  );
  const pageText = clean(html);
  const tagOrigin = tagValue(tags, 'cty_', 'origin_', 'country_', 'ori_country_');
  const originField = pick(
    fields,
    'coffee origin',
    'origin',
    'country of origin',
    'country of origin beans',
    'coffee bean origin',
    'origine',
    'provenienza'
  );
  const origin =
    clean(originField) ||
    detectCountry(`${tagOrigin} ${title} ${brand} ${meta.description ?? ''} ${tags.join(' ')}`) ||
    (tagOrigin ? titleWords(tagOrigin) : null);
  const tagRegion = tagValue(tags, 'reg_', 'region_');
  const tagVariety = tagValue(tags, 'var_', 'variety_', 'varietal_');
  const region =
    clean(pick(fields, 'region', 'growing region', 'growing location', 'regione', 'area', 'zone')) ||
    (tagRegion ? titleWords(tagRegion) : null);
  const variety =
    clean(pick(fields, 'variety', 'varietals', 'varietal', 'botanical variety', 'cultivar', 'varietà')) ||
    (tagVariety ? titleWords(tagVariety) : null);
  const processField = firstNonEmpty(
    pick(fields, 'process', 'processing', 'bean processing', 'processo'),
    tagValue(tags, 'proc_', 'process_'),
    jsonLd.properties.process
  );
  const process = processField ? normalizeProcess(processField) : detectProcess(`${title} ${tags.join(' ')} ${pageText}`);
  const roast = detectRoast(
    firstNonEmpty(
      pick(fields, 'roast level', 'roast', 'roast degree', 'tostatura', 'roast profile'),
      tagValue(tags, 'roast_'),
      jsonLd.properties['roast level'],
      tags.join(' '),
      title,
      pageText
    )
  );
  const brewMethod = detectBrewMethod(
    firstNonEmpty(
      pick(fields, 'roast type', 'brew method', 'brewing method', 'brew', 'metodo', 'suitable for', 'recommended for', 'best for'),
      tagValue(tags, 'meth_', 'brew_', 'brewmethod_'),
      jsonLd.properties.brewMethod,
      tags.join(' '),
      title
    )
  );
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
  const weightG =
    extractWeight(
      variantGrams,
      tagValue(tags, 'size_', 'weight_'),
      pick(fields, 'weight', 'size', 'packaging', 'contents', 'confezione', 'peso'),
      title,
      shopify?.variants?.map((variant) => variant.title).join(' ')
    ) ?? commonWeightFromHtml(html);
  const shopifyPrice = shopify?.variants
    ?.map((variant) => variant.price)
    .find((price): price is number => typeof price === 'number' && price > 0);
  const price =
    numberFromPrice(shopifyPrice ? shopifyPrice / 100 : null) ??
    jsonLd.price ??
    numberFromPrice(meta['product:price:amount'] ?? meta['og:price:amount']) ??
    numberFromPrice(pick(fields, 'price', 'prezzo'));
  const decaf = detectDecaf(`${title} ${brand} ${finalUrl} ${tags.join(' ')} ${description ?? ''}`);
  const packageNotes = parseNotes(fields, tags, description);
  const name = cleanProductName(title, detectCountry(title) ?? origin, brand) || null;

  return {
    name,
    description,
    roastery: brand || null,
    producer: producer || null,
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
