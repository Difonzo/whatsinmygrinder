import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { localEditorPlugin } from './server/editor-plugin';

const root = path.dirname(fileURLToPath(import.meta.url));
const palettes = ['difonzo', 'paolo', 'lorenzo'];

/** Injects the default theme from data/site.json into the first-paint script in index.html. */
function siteDefaultsPlugin(): Plugin {
  return {
    name: 'site-defaults',
    transformIndexHtml(html) {
      let palette = 'difonzo';
      let mode = 'dark';
      try {
        const config = JSON.parse(readFileSync(path.join(root, 'data/site.json'), 'utf8'));
        const theme = config?.theme ?? {};
        if (palettes.includes(theme.defaultPalette)) palette = theme.defaultPalette;
        if (theme.defaultMode === 'light' || theme.defaultMode === 'dark') mode = theme.defaultMode;
      } catch {
        // Keep the built-in defaults if the file is missing or invalid.
      }
      return html.replaceAll('__DEFAULT_PALETTE__', JSON.stringify(palette)).replaceAll('__DEFAULT_MODE__', JSON.stringify(mode));
    }
  };
}

export default defineConfig({
  base: './',
  // Keep the local editor API off the network: it has no auth by design.
  server: { host: 'localhost' },
  plugins: [svelte(), localEditorPlugin(root), siteDefaultsPlugin()]
});
