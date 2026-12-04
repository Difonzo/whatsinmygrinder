import rawConfig from '../../data/site.json';
import { statIds, type StatId } from './home';

export const paletteIds = ['difonzo', 'paolo', 'lorenzo'] as const;
export type PaletteId = (typeof paletteIds)[number];
export type ColorMode = 'dark' | 'light';

export interface SiteConfig {
  theme: {
    defaultPalette: PaletteId;
    defaultMode: ColorMode;
  };
  home: {
    now: string | null;
    stats: StatId[];
    ranking: {
      limit: number;
      slugs: string[];
    };
    recent: {
      limit: number;
    };
  };
}

export const defaultSiteConfig: SiteConfig = {
  theme: { defaultPalette: 'difonzo', defaultMode: 'dark' },
  home: {
    now: null,
    stats: [...statIds],
    ranking: { limit: 10, slugs: [] },
    recent: { limit: 6 }
  }
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPalette(value: unknown): value is PaletteId {
  return typeof value === 'string' && (paletteIds as readonly string[]).includes(value);
}

function isMode(value: unknown): value is ColorMode {
  return value === 'dark' || value === 'light';
}

function readLimit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(100, Math.max(0, Math.floor(value)));
}

function isStatId(value: string): value is StatId {
  return (statIds as readonly string[]).includes(value);
}

function readStats(value: unknown): StatId[] {
  if (!isRecord(value)) return [...defaultSiteConfig.home.stats];
  const stats: StatId[] = [];
  for (const [id, visible] of Object.entries(value)) {
    if (visible !== true || !isStatId(id) || stats.includes(id)) continue;
    stats.push(id);
  }
  return stats;
}

function readSlug(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readSlugs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const slugs = value
    .filter((slug): slug is string => typeof slug === 'string')
    .map((slug) => slug.trim())
    .filter(Boolean);
  return [...new Set(slugs)];
}

/** Turns the JSON file into a complete config, so a typo cannot break the home page. */
export function normalizeSiteConfig(value: unknown): SiteConfig {
  const source = isRecord(value) ? value : {};
  const theme = isRecord(source.theme) ? source.theme : {};
  const home = isRecord(source.home) ? source.home : {};
  const ranking = isRecord(home.ranking) ? home.ranking : {};
  const recent = isRecord(home.recent) ? home.recent : {};

  return {
    theme: {
      defaultPalette: isPalette(theme.defaultPalette) ? theme.defaultPalette : defaultSiteConfig.theme.defaultPalette,
      defaultMode: isMode(theme.defaultMode) ? theme.defaultMode : defaultSiteConfig.theme.defaultMode
    },
    home: {
      now: readSlug(home.now),
      stats: readStats(home.stats),
      ranking: {
        limit: readLimit(ranking.limit, defaultSiteConfig.home.ranking.limit),
        slugs: readSlugs(ranking.slugs)
      },
      recent: {
        limit: readLimit(recent.limit, defaultSiteConfig.home.recent.limit)
      }
    }
  };
}

export const siteConfig = normalizeSiteConfig(rawConfig);
