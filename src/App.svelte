<script lang="ts">
  import { tick } from 'svelte';
  import Header from './components/Header.svelte';
  import HomeView from './components/HomeView.svelte';
  import ArchiveView from './components/ArchiveView.svelte';
  import CoffeeModal from './components/CoffeeModal.svelte';
  import EditorView from './components/EditorView.svelte';
  import { coffees } from './lib/coffees';
  import { closeCoffee, navigate, readRoute, route, setArchiveFilters, syncRouteFromLocation, type View } from './lib/router';
  import type { ArchiveFilters } from './lib/archive';
  import { confirmDiscardChanges } from './lib/editor-state';
  import type { Coffee } from './lib/types';

  const dev = import.meta.env.DEV;
  let editorSlug = $state<string | null>(null);
  let lastView: View = $route.view;
  let selectedCoffee = $derived($route.coffee ? (coffees.find((coffee) => coffee.slug === $route.coffee) ?? null) : null);

  $effect(() => {
    const view = $route.view;
    if (view === lastView) return;
    lastView = view;
    tick().then(() => document.getElementById('main')?.focus());
  });

  function editCoffee(coffee: Coffee) {
    editorSlug = coffee.slug;
    navigate('editor');
  }

  function filterFromModal(filters: Partial<ArchiveFilters>) {
    closeCoffee();
    setArchiveFilters(filters);
  }

  function handlePopState() {
    const next = readRoute();
    if ($route.view === 'editor' && next.view !== 'editor' && !confirmDiscardChanges()) {
      history.pushState({}, '', `${location.pathname}?view=editor`);
      return;
    }
    route.set(next);
  }
</script>

<svelte:window onhashchange={syncRouteFromLocation} onpopstate={handlePopState} />
<div class="app-shell" inert={selectedCoffee !== null ? true : undefined}>
  <a class="skip-link" href="#main">Skip to content</a>
  <Header active={$route.view} {dev} />
  <svelte:boundary>
    {#if $route.view === 'home'}
      <HomeView {dev} />
    {:else if $route.view === 'archive'}
      <ArchiveView />
    {:else if dev}
      <EditorView initialSlug={editorSlug} />
    {/if}
    {#snippet failed(_error, reset)}
      <main class="page" id="main" tabindex="-1">
        <h1>Something went wrong</h1>
        <p class="quiet-note">The view could not be rendered. Try again or reload the page.</p>
        <button class="button-secondary" onclick={reset}>Try again</button>
      </main>
    {/snippet}
  </svelte:boundary>
  <footer class="site-footer">
    <span>WHATSINMYGRINDER</span>
    <div class="footer-meta">
      <span class="footer-note">{coffees.length} coffees · made with curiosity</span>
      <nav class="footer-links" aria-label="Project links">
        <a href="https://github.com/Difonzo/whatsinmygrinder" target="_blank" rel="noopener noreferrer">source</a>
        <a href="https://github.com/Difonzo" target="_blank" rel="noopener noreferrer">@Difonzo</a>
      </nav>
    </div>
  </footer>
</div>
{#if selectedCoffee}
  <CoffeeModal coffee={selectedCoffee} {dev} onclose={closeCoffee} onedit={editCoffee} onfilter={filterFromModal} />
{/if}
