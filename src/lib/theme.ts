export type PaletteId = 'difonzo' | 'paolo' | 'lorenzo';
export type ColorMode = 'dark' | 'light';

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

export function readTheme(): { palette: PaletteId; mode: ColorMode } {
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

export function applyTheme(palette: PaletteId, mode: ColorMode) {
  document.documentElement.dataset.palette = palette;
  document.documentElement.dataset.theme = mode;
}

export function saveTheme(palette: PaletteId, mode: ColorMode) {
  applyTheme(palette, mode);
  try {
    localStorage.setItem(PALETTE_KEY, palette);
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // La selezione resta attiva per la sessione anche senza localStorage.
  }
}

export function initializeTheme() {
  const theme = readTheme();
  applyTheme(theme.palette, theme.mode);
}
