<script lang="ts">
  import { onMount, createEventDispatcher } from 'svelte';
  export let active = 'home';
  export let dev = false;
  const dispatch = createEventDispatcher<{ navigate: string }>();
  let theme: 'dark' | 'light' = 'dark';

  onMount(() => {
    theme = (localStorage.getItem('wimg-theme') as 'dark' | 'light') || 'dark';
    document.documentElement.dataset.theme = theme;
  });
  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('wimg-theme', theme);
  }
</script>

<header class="site-header">
  <a class="brand" href="#home" aria-label="whatsinmygrinder home" on:click|preventDefault={() => dispatch('navigate', 'home')}>
    <span class="brand-mark" aria-hidden="true">w.</span>
    <span><strong>whatsinmygrinder</strong><small>PERSONAL COFFEE JOURNAL</small></span>
  </a>
  <div class="header-actions">
    <nav aria-label="Navigazione principale">
      <button class:active={active === 'home'} on:click={() => dispatch('navigate', 'home')}>Classifica</button>
      <button class:active={active === 'archive'} on:click={() => dispatch('navigate', 'archive')}>Archivio</button>
      {#if dev}<button class:active={active === 'editor'} on:click={() => dispatch('navigate', 'editor')}>Editor <span class="dev-dot"></span></button>{/if}
    </nav>
    <button class="theme-toggle" aria-label="Cambia tema" title={theme === 'dark' ? 'Passa al tema chiaro' : 'Passa al tema scuro'} on:click={toggleTheme}>{theme === 'dark' ? '☼' : '☾'}</button>
  </div>
</header>
