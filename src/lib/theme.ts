import { writable } from 'svelte/store';

export type PaletteId = 'difonzo' | 'paolo' | 'lorenzo';
export type ColorMode = 'dark' | 'light';

export interface Theme {
  palette: PaletteId;
  mode: ColorMode;
}

export const palettes: { id: PaletteId; label: string }[] = [
  { id: 'difonzo', label: 'Difonzo' },
  { id: 'paolo', label: 'Paolo' },
  { id: 'lorenzo', label: 'Lorenzo' }
];

export const siteConfig: { defaultPalette: PaletteId; defaultMode: ColorMode } = {
  defaultPalette: 'difonzo',
  defaultMode: 'dark'
};

const PALETTE_KEY = 'wimg-palette';
const MODE_KEY = 'wimg-theme';

function isPalette(value: string | null): value is PaletteId {
  return palettes.some((palette) => palette.id === value);
}

function isMode(value: string | null): value is ColorMode {
  return value === 'dark' || value === 'light';
}

export function readTheme(): Theme {
  try {
    const palette = localStorage.getItem(PALETTE_KEY);
    const mode = localStorage.getItem(MODE_KEY);
    return {
      palette: isPalette(palette) ? palette : siteConfig.defaultPalette,
      mode: isMode(mode) ? mode : siteConfig.defaultMode
    };
  } catch {
    return { palette: siteConfig.defaultPalette, mode: siteConfig.defaultMode };
  }
}

export const theme = writable<Theme>(readTheme());

export function applyTheme(value: Theme) {
  document.documentElement.dataset.palette = value.palette;
  document.documentElement.dataset.theme = value.mode;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    const surface = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim();
    if (surface) meta.content = surface;
  }
}

export function saveTheme(palette: PaletteId, mode: ColorMode) {
  const next = { palette, mode };
  theme.set(next);
  applyTheme(next);
  try {
    localStorage.setItem(PALETTE_KEY, palette);
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // La selezione resta attiva per la sessione anche senza localStorage.
  }
}

export function initializeTheme() {
  const current = readTheme();
  theme.set(current);
  applyTheme(current);
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== PALETTE_KEY && event.key !== MODE_KEY) return;
    const current = readTheme();
    theme.set(current);
    applyTheme(current);
  });
}
