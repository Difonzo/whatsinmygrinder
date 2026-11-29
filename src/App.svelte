<script lang="ts">
  import { tick } from 'svelte';
  import Header from './components/Header.svelte';
  import HomeView from './components/HomeView.svelte';
  import ArchiveView from './components/ArchiveView.svelte';
  import CoffeeModal from './components/CoffeeModal.svelte';
  import EditorView from './components/EditorView.svelte';
  import { coffees } from './lib/coffees';
  import { closeCoffee, navigate, readRoute, route, syncRouteFromLocation, type View } from './lib/router';
  import { confirmDiscardChanges } from './lib/editor-state';
  import type { Coffee } from './lib/types';

  const dev = import.meta.env.DEV;
  let editorSlug: string | null = null;
  let selectedCoffee: Coffee | null = null;
  let lastView: View = $route.view;

  $: selectedCoffee = $route.coffee ? coffees.find((coffee) => coffee.slug === $route.coffee) ?? null : null;
  $: if ($route.view !== lastView) {
    lastView = $route.view;
    tick().then(() => document.getElementById('main')?.focus());
  }

  function editCoffee(coffee: Coffee) {
    editorSlug = coffee.slug;
    navigate('editor');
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

<svelte:window on:hashchange={syncRouteFromLocation} on:popstate={handlePopState} />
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
  <footer class="site-footer"><span>WHATSINMYGRINDER</span><span>{coffees.length} coffees · made with curiosity</span></footer>
</div>
{#if selectedCoffee}
  <CoffeeModal coffee={selectedCoffee} {dev} on:close={closeCoffee} on:edit={(event) => editCoffee(event.detail)} />
{/if}
