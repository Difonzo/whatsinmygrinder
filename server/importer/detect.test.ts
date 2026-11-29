import { describe, expect, it } from 'vitest';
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
  parseNotes,
  splitNotes
} from './detect';

describe('detectProcess', () => {
  it('recognises common processes', () => {
    expect(detectProcess('Double fermented washed')).toBe('double fermented washed');
    expect(detectProcess('Anaerobic natural')).toBe('anaerobic natural');
    expect(detectProcess('Natural anaerobic')).toBe('anaerobic natural');
    expect(detectProcess('Washed')).toBe('washed');
    expect(detectProcess('Honey')).toBe('honey');
    expect(detectProcess('Carbonic maceration')).toBe('carbonic maceration');
    expect(detectProcess('Unknown')).toBeNull();
  });
});

describe('detectCountry', () => {
  it('matches localised aliases with word boundaries', () => {
    expect(detectCountry('Ethiopia Yirgacheffe')).toBe('Ethiopia');
    expect(detectCountry('Etiopia')).toBe('Ethiopia');
    expect(detectCountry('Costa Rica Tarrazú')).toBe('Costa Rica');
    expect(detectCountry('Kenya AA')).toBe('Kenya');
    expect(detectCountry('Not a country')).toBeNull();
  });
});

describe('detectRoast', () => {
  it('maps roast levels', () => {
    expect(detectRoast('Light')).toBe('light');
    expect(detectRoast('MEDIUM roast')).toBe('medium');
    expect(detectRoast('dark')).toBe('dark');
    expect(detectRoast('')).toBeNull();
    expect(detectRoast('omni')).toBeNull();
  });
});

describe('detectBrewMethod', () => {
  it('maps brew methods', () => {
    expect(detectBrewMethod('Filter roast')).toBe('filter');
    expect(detectBrewMethod('V60')).toBe('filter');
    expect(detectBrewMethod('Espresso')).toBe('espresso');
    expect(detectBrewMethod('Moka')).toBe('espresso');
    expect(detectBrewMethod('Omni')).toBe('omni');
    expect(detectBrewMethod('Suitable for filter and espresso')).toBe('omni');
    expect(detectBrewMethod('')).toBeNull();
  });
});

describe('detectDecaf', () => {
  it('detects decaffeinated coffees', () => {
    expect(detectDecaf('Decaf Colombia')).toBe(true);
    expect(detectDecaf('caffeine-free blend')).toBe(true);
    expect(detectDecaf('Colombia Huila')).toBe(false);
  });
});

describe('notes', () => {
  it('splits and trims notes', () => {
    expect(splitNotes('Chocolate, citrus; floral | honey')).toEqual(['Chocolate', 'citrus', 'floral', 'honey']);
    expect(splitNotes('and cocoa')).toEqual(['cocoa']);
  });

  it('reads notes from fields, tags and descriptions', () => {
    expect(parseNotes({ 'tasting notes': 'Chocolate, citrus' }, [], null)).toEqual(['Chocolate', 'citrus']);
    expect(parseNotes({}, ['tasting note: floral'], null)).toEqual(['floral']);
    expect(parseNotes({}, [], 'Tasting notes: honey, peach.')).toEqual(['honey', 'peach']);
    expect(parseNotes({}, [], 'No notes here.')).toEqual([]);
  });
});

describe('weights', () => {
  it('extracts the first valid weight', () => {
    expect(extractWeight(null, '250 g')).toBe(250);
    expect(extractWeight(100, '250 g')).toBe(100);
    expect(extractWeight(undefined, '1 kg')).toBeNull();
  });

  it('picks the most common weight on the page', () => {
    expect(commonWeightFromHtml('<p>250 g</p><p>250g</p><p>15 g</p>')).toBe(250);
  });
});

describe('processes and names', () => {
  it('normalises free-text processes', () => {
    expect(normalizeProcess('Washed')).toBe('washed');
    expect(normalizeProcess('Kent')).toBe('kent');
    expect(normalizeProcess('   ')).toBeNull();
  });

  it('cleans brand, country and weight from product names', () => {
    expect(cleanProductName('ACME Colombia Huila 250 g', 'Colombia', 'ACME')).toBe('Huila');
    expect(cleanProductName('ACME Ethiopia Yirgacheffe - Filter', 'Ethiopia', 'ACME')).toBe('Yirgacheffe');
  });
});
