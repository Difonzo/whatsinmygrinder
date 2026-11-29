<script lang="ts">
  import { palettes, saveTheme, theme, type PaletteId } from '../lib/theme';
  import { navigate } from '../lib/router';
  export let active = 'home';
  export let dev = false;

  function changePalette(event: Event) {
    saveTheme((event.currentTarget as HTMLSelectElement).value as PaletteId, $theme.mode);
  }
  function toggleTheme() {
    saveTheme($theme.palette, $theme.mode === 'dark' ? 'light' : 'dark');
  }
</script>

<header class="site-header">
  <button type="button" class="brand" on:click={() => navigate('home')}>
    <span class="brand-mark">w.</span>
    <span><strong>whatsinmygrinder</strong><span class="visually-hidden"> home</span></span>
  </button>
  <div class="header-actions">
    <nav aria-label="Main navigation">
      <button type="button" class:active={active === 'home'} aria-current={active === 'home' ? 'page' : undefined} on:click={() => navigate('home')}>Ranking</button>
      <button type="button" class:active={active === 'archive'} aria-current={active === 'archive' ? 'page' : undefined} on:click={() => navigate('archive')}>Archive</button>
      {#if dev}<button type="button" class:active={active === 'editor'} aria-current={active === 'editor' ? 'page' : undefined} on:click={() => navigate('editor')}>Editor <span class="dev-dot" aria-hidden="true"></span></button>{/if}
    </nav>
    <select class="theme-select" aria-label="Theme" title="Theme" value={$theme.palette} on:change={changePalette}>
      {#each palettes as item (item.id)}<option value={item.id}>{item.label}</option>{/each}
    </select>
    <button
      type="button"
      class="theme-toggle"
      aria-label={$theme.mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={$theme.mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      on:click={toggleTheme}
    ><span aria-hidden="true">{$theme.mode === 'dark' ? '☼' : '☾'}</span></button>
  </div>
</header>
