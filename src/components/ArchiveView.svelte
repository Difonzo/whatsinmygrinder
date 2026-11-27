<script lang="ts">
  import { coffees, splitOrigins } from '../lib/coffees';
  import type { Coffee } from '../lib/types';
  import { createEventDispatcher } from 'svelte';
  import CoffeeCard from './CoffeeCard.svelte';
  const dispatch = createEventDispatcher<{ open: Coffee }>();
  const query = new URLSearchParams(location.search);
  let search = query.get('search') ?? '';
  let origin = query.get('origin') ?? '';
  let roastery = query.get('roastery') ?? '';
  let brewMethod = query.get('brewMethod') ?? '';
  let roast = query.get('roast') ?? '';
  let process = query.get('process') ?? '';
  let decaf = query.get('decaf') ?? '';
  let rating = query.get('rating') ?? '';
  let sort = query.get('sort') ?? 'date';
  $: origins = [...new Set(coffees.flatMap((coffee) => splitOrigins(coffee.origin)))].sort((a, b) => a.localeCompare(b));
  $: roasteries = [...new Set(coffees.map((coffee) => coffee.roastery).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b));
  $: processes = [...new Set(coffees.map((coffee) => coffee.process).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b));
  $: filtered = coffees.filter((coffee) => {
    const haystack = [coffee.name, coffee.roastery, coffee.origin, coffee.region, coffee.variety, coffee.process, coffee.packageNotes.join(' '), coffee.myNotes]
      .filter(Boolean).join(' ').toLocaleLowerCase('it');
    const methods = brewMethod.split(',').filter(Boolean);
    return (!search || haystack.includes(search.trim().toLocaleLowerCase('it'))) &&
      (!origin || splitOrigins(coffee.origin).includes(origin)) &&
      (!roastery || coffee.roastery === roastery) &&
      (!methods.length || methods.includes(coffee.brewMethod ?? '')) &&
      (!roast || coffee.roast === roast) &&
      (!process || coffee.process === process) &&
      (!decaf || coffee.decaf === (decaf === 'yes')) &&
      (!rating || (rating === 'rated' ? coffee.rating !== null : coffee.rating === null));
  }).sort((a, b) => {
    if (sort === 'rating') return (b.rating ?? -1) - (a.rating ?? -1) || (a.name ?? '').localeCompare(b.name ?? '');
    if (sort === 'name') return (a.name ?? '').localeCompare(b.name ?? '');
    if (sort === 'roastery') return (a.roastery ?? '').localeCompare(b.roastery ?? '') || (a.name ?? '').localeCompare(b.name ?? '');
    return (b.firstTasted ?? '').localeCompare(a.firstTasted ?? '') || (a.name ?? '').localeCompare(b.name ?? '');
  });
  $: activeFilters = Boolean(search || origin || roastery || brewMethod || roast || process || decaf || rating);
  $: originCounts = countBy((coffee) => splitOrigins(coffee.origin));
  $: roasteryCounts = countBy((coffee) => coffee.roastery ? [coffee.roastery] : []);
  $: syncUrl(search, origin, roastery, brewMethod, roast, process, decaf, rating, sort);

  function countBy(get: (coffee: Coffee) => string[]) {
    const counts = new Map<string, number>();
    coffees.forEach((coffee) => get(coffee).forEach((item) => counts.set(item, (counts.get(item) ?? 0) + 1)));
    return counts;
  }
  function reset() {
    search = origin = roastery = brewMethod = roast = process = decaf = rating = '';
    sort = 'date';
  }
  function syncUrl(...values: string[]) {
    const keys = ['search', 'origin', 'roastery', 'brewMethod', 'roast', 'process', 'decaf', 'rating', 'sort'];
    const params = new URLSearchParams([['view', 'archive']]);
    values.forEach((value, index) => {
      if (value && !(keys[index] === 'sort' && value === 'date')) params.set(keys[index], value);
    });
    const searchString = `?${params.toString()}`;
    if (location.search !== searchString) {
      history.replaceState(history.state, '', `${location.pathname}${searchString}${location.hash}`);
    }
  }
</script>

<main class="page archive">
  <section class="page-title">
    <p class="eyebrow">IL MIO ARCHIVIO</p>
    <h1>Tutti i caffè</h1>
    <p>Un posto per ricordare ogni origine, processo e tazza.</p>
  </section>
  <section class="filters" aria-label="Filtri archivio">
    <label class="search-field"><span aria-hidden="true">⌕</span><input bind:value={search} placeholder="Cerca caffè, note, origine…" aria-label="Cerca nell’archivio" /></label>
    <label><span>Origine</span><select bind:value={origin}><option value="">Tutte</option>{#each origins as item}<option value={item}>{item} ({originCounts.get(item) ?? 0})</option>{/each}</select></label>
    <label><span>Torrefattore</span><select bind:value={roastery}><option value="">Tutti</option>{#each roasteries as item}<option value={item}>{item} ({roasteryCounts.get(item) ?? 0})</option>{/each}</select></label>
    <label><span>Metodo</span><select bind:value={brewMethod}><option value="">Tutti</option><option value="filter">Filter</option><option value="espresso">Espresso</option><option value="omni">Omni</option><option value="filter,omni">Filter + Omni</option><option value="espresso,omni">Espresso + Omni</option></select></label>
    <label><span>Tostatura</span><select bind:value={roast}><option value="">Tutte</option><option value="light">Light</option><option value="medium">Medium</option><option value="dark">Dark</option></select></label>
    <label><span>Processo</span><select bind:value={process}><option value="">Tutti</option>{#each processes as item}<option value={item}>{item}</option>{/each}</select></label>
    <label><span>Decaf</span><select bind:value={decaf}><option value="">Tutti</option><option value="no">No decaf</option><option value="yes">Solo decaf</option></select></label>
    <label><span>Valutazione</span><select bind:value={rating}><option value="">Tutti</option><option value="rated">Solo valutati</option><option value="unrated">Da valutare</option></select></label>
    <label><span>Ordina per</span><select bind:value={sort}><option value="date">Data (più recenti)</option><option value="rating">Voto (più alti)</option><option value="name">Nome (A–Z)</option><option value="roastery">Torrefattore (A–Z)</option></select></label>
  </section>
  <div class="results-bar"><p>Mostrati <strong>{filtered.length}</strong> di {coffees.length} caffè</p>{#if activeFilters}<button class="text-link" on:click={reset}>Reset filtri <span>×</span></button>{/if}</div>
  {#if filtered.length}
    <div class="coffee-grid">
      {#each filtered as coffee (coffee.slug)}<CoffeeCard {coffee} on:open={(event) => dispatch('open', event.detail)} />{/each}
    </div>
  {:else}<div class="empty-state"><p>Nessun caffè corrisponde ai filtri.</p><button class="text-link" on:click={reset}>Azzera la ricerca →</button></div>{/if}
</main>
