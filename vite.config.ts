import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localEditorPlugin } from './server/editor-plugin';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: './',
  // Keep the local editor API off the network: it has no auth by design.
  server: { host: 'localhost' },
  plugins: [svelte(), localEditorPlugin(root)]
});
