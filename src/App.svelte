<script lang="ts">
  import Header from './components/Header.svelte';
  import HomeView from './components/HomeView.svelte';
  import ArchiveView from './components/ArchiveView.svelte';
  import CoffeeModal from './components/CoffeeModal.svelte';
  import EditorView from './components/EditorView.svelte';
  import { coffees } from './lib/coffees';
  import type { Coffee } from './lib/types';

  const dev = import.meta.env.DEV;
  const initialView = new URLSearchParams(location.search).get('view');
  let activeView: 'home' | 'archive' | 'editor' = initialView === 'archive' ? 'archive' : 'home';
  let selectedCoffee: Coffee | null = null;
  let modalOpenedByApp = false;
  let editorSlug: string | null = null;

  function syncHash() {
    const match = location.hash.match(/^#coffee\/([a-z0-9-]+)$/);
    selectedCoffee = match ? coffees.find((coffee) => coffee.slug === match[1]) ?? null : null;
    if (!selectedCoffee) modalOpenedByApp = false;
    const view = new URLSearchParams(location.search).get('view');
    if (view === 'archive') activeView = 'archive';
    else if (activeView !== 'editor') activeView = 'home';
  }
  function openCoffee(coffee: Coffee) {
    modalOpenedByApp = true;
    history.pushState({ coffeeModal: true }, '', `${location.pathname}${location.search}#coffee/${coffee.slug}`);
    selectedCoffee = coffee;
  }
  function closeCoffee() {
    if (modalOpenedByApp && location.hash.startsWith('#coffee/')) {
      history.back();
    } else {
      history.replaceState(history.state, '', `${location.pathname}${location.search}`);
      selectedCoffee = null;
      modalOpenedByApp = false;
    }
  }
  function navigate(view: string) {
    if (view === 'home') {
      activeView = 'home';
      history.pushState({}, '', location.pathname);
    } else if (view === 'archive') {
      activeView = 'archive';
      history.pushState({}, '', `${location.pathname}?view=archive`);
    } else if (view === 'editor' && dev) {
      activeView = 'editor';
    }
  }
  function editCoffee(coffee: Coffee) {
    editorSlug = coffee.slug;
    activeView = 'editor';
    history.replaceState(history.state, '', `${location.pathname}${location.search}`);
    selectedCoffee = null;
    modalOpenedByApp = false;
  }
  syncHash();
</script>

<svelte:window on:hashchange={syncHash} on:popstate={syncHash} />
<div class="app-shell">
  <Header active={activeView} {dev} on:navigate={(event) => navigate(event.detail)} />
  {#if activeView === 'home'}
    <HomeView {dev} on:open={(event) => openCoffee(event.detail)} on:navigate={(event) => navigate(event.detail)} />
  {:else if activeView === 'archive'}
    <ArchiveView on:open={(event) => openCoffee(event.detail)} />
  {:else if dev}
    <EditorView initialSlug={editorSlug} />
  {/if}
  <footer class="site-footer"><span>WHATSINMYGRINDER</span><span>{coffees.length} coffees · made with curiosity</span></footer>
</div>
{#if selectedCoffee}
  <CoffeeModal coffee={selectedCoffee} {dev} on:close={closeCoffee} on:edit={(event) => editCoffee(event.detail)} />
{/if}
