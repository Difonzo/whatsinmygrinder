import { describe, expect, it } from 'vitest';
import { defaultSiteConfig, normalizeSiteConfig } from './site-config';

describe('site configuration', () => {
  it('falls back to the defaults for missing or invalid values', () => {
    expect(normalizeSiteConfig(null)).toEqual(defaultSiteConfig);
    expect(normalizeSiteConfig({ theme: { defaultPalette: 'unknown', defaultMode: 'neon' } }).theme).toEqual(defaultSiteConfig.theme);
  });

  it('accepts a valid theme, stat order and limits', () => {
    const config = normalizeSiteConfig({
      theme: { defaultPalette: 'paolo', defaultMode: 'light' },
      home: {
        now: ' cosimo ',
        stats: { topNote: true, coffees: true, decaf: false, nope: true },
        ranking: { limit: 4, slugs: [' cosimo ', 'cosimo', 'kokosa'] },
        recent: { limit: 3 }
      }
    });

    expect(config.theme).toEqual({ defaultPalette: 'paolo', defaultMode: 'light' });
    expect(config.home.now).toBe('cosimo');
    expect(config.home.stats).toEqual(['topNote', 'coffees']);
    expect(config.home.ranking).toEqual({ limit: 4, slugs: ['cosimo', 'kokosa'] });
    expect(config.home.recent.limit).toBe(3);
  });

  it('clamps limits and reads stats as visibility flags', () => {
    expect(normalizeSiteConfig({ home: { now: 42 } }).home.now).toBeNull();
    expect(normalizeSiteConfig({ home: { stats: {} } }).home.stats).toEqual([]);
    expect(normalizeSiteConfig({ home: { stats: { coffees: false } } }).home.stats).toEqual([]);
    expect(normalizeSiteConfig({ home: { stats: ['coffees'] } }).home.stats).toEqual(defaultSiteConfig.home.stats);
    expect(normalizeSiteConfig({ home: { ranking: { limit: -3 }, recent: { limit: 2.8 } } }).home).toMatchObject({
      ranking: { limit: 0 },
      recent: { limit: 2 }
    });
  });
});
