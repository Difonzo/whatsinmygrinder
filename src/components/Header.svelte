<script lang="ts">
  import { palettes, saveTheme, theme, type PaletteId } from '../lib/theme';
  import { navigate, type View } from '../lib/router';
  let { active = 'home', dev = false }: { active?: View; dev?: boolean } = $props();

  function changePalette(event: Event) {
    saveTheme((event.currentTarget as HTMLSelectElement).value as PaletteId, $theme.mode);
  }
  function toggleTheme() {
    saveTheme($theme.palette, $theme.mode === 'dark' ? 'light' : 'dark');
  }
</script>

<header class="site-header">
  <button type="button" class="brand" onclick={() => navigate('home')}>
    <span class="brand-mark">w.</span>
    <span><strong>whatsinmygrinder</strong><span class="visually-hidden"> home</span></span>
  </button>
  <div class="header-actions">
    <nav aria-label="Main navigation">
      <button
        type="button"
        class:active={active === 'home'}
        aria-current={active === 'home' ? 'page' : undefined}
        onclick={() => navigate('home')}
      >
        Ranking
      </button>
      <button
        type="button"
        class:active={active === 'archive'}
        aria-current={active === 'archive' ? 'page' : undefined}
        onclick={() => navigate('archive')}
      >
        Archive
      </button>
      {#if dev}<button
          type="button"
          class:active={active === 'editor'}
          aria-current={active === 'editor' ? 'page' : undefined}
          onclick={() => navigate('editor')}
        >
          Editor <span class="dev-dot" aria-hidden="true"></span>
        </button>{/if}
    </nav>
    <select class="theme-select" aria-label="Theme" title="Theme" value={$theme.palette} onchange={changePalette}>
      {#each palettes as item (item.id)}<option value={item.id}>{item.label}</option>{/each}
    </select>
    <button
      type="button"
      class="theme-toggle"
      aria-label={$theme.mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={$theme.mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      onclick={toggleTheme}
    >
      <span aria-hidden="true">{$theme.mode === 'dark' ? '☼' : '☾'}</span>
    </button>
  </div>
</header>
