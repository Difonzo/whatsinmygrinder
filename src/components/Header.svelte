<script lang="ts">
  import { onMount, createEventDispatcher } from 'svelte';
  import {
    palettes,
    readTheme,
    saveTheme,
    siteConfig,
    type ColorMode,
    type PaletteId
  } from '../lib/theme';
  export let active = 'home';
  export let dev = false;
  const dispatch = createEventDispatcher<{ navigate: string }>();
  let palette: PaletteId = siteConfig.defaultPalette;
  let theme: ColorMode = siteConfig.defaultMode;

  onMount(() => {
    const current = readTheme();
    palette = current.palette;
    theme = current.mode;
  });
  function changePalette(event: Event) {
    palette = (event.currentTarget as HTMLSelectElement).value as PaletteId;
    saveTheme(palette, theme);
  }
  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    saveTheme(palette, theme);
  }
</script>

<header class="site-header">
  <a class="brand" href="#home" aria-label="whatsinmygrinder home" on:click|preventDefault={() => dispatch('navigate', 'home')}>
    <span class="brand-mark" aria-hidden="true">w.</span>
    <span><strong>whatsinmygrinder</strong></span>
  </a>
  <div class="header-actions">
    <nav aria-label="Main navigation">
      <button class:active={active === 'home'} on:click={() => dispatch('navigate', 'home')}>Ranking</button>
      <button class:active={active === 'archive'} on:click={() => dispatch('navigate', 'archive')}>Archive</button>
      {#if dev}<button class:active={active === 'editor'} on:click={() => dispatch('navigate', 'editor')}>Editor <span class="dev-dot"></span></button>{/if}
    </nav>
    <select class="theme-select" aria-label="Theme" title="Theme" value={palette} on:change={changePalette}>
      {#each palettes as item}<option value={item.id}>{item.label}</option>{/each}
    </select>
    <button class="theme-toggle" aria-label="Change theme" title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} on:click={toggleTheme}>{theme === 'dark' ? '☼' : '☾'}</button>
  </div>
</header>
