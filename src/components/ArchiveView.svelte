<script lang="ts">
  import { get } from 'svelte/store';
  import { coffees, splitOrigins } from '../lib/coffees';
  import type { Coffee } from '../lib/types';
  import { emptyFilters, filterCoffees, sameText, uniqueStrings, type ArchiveFilters } from '../lib/archive';
  import { replaceFilters, route } from '../lib/router';
  import CoffeeCard from './CoffeeCard.svelte';

  const originOptions = uniqueStrings(coffees.flatMap((coffee) => splitOrigins(coffee.origin)));
  const roasteryOptions = uniqueStrings(coffees.map((coffee) => coffee.roastery));
  const processOptions = uniqueStrings(coffees.map((coffee) => coffee.process));
  const initial = get(route).filters;
  const canonical = (value: string, options: string[]) => options.find((option) => sameText(option, value)) ?? value;

  let filters = $state<ArchiveFilters>({
    ...initial,
    origin: canonical(initial.origin, originOptions),
    roastery: canonical(initial.roastery, roasteryOptions),
    process: canonical(initial.process, processOptions)
  });
  let announcement = $state('');
  let announceTimer: ReturnType<typeof setTimeout> | undefined;
  let filtered = $derived(filterCoffees(coffees, filters));
  let activeFilters = $derived(
    Boolean(
      filters.search ||
      filters.origin ||
      filters.roastery ||
      filters.brewMethod ||
      filters.roast ||
      filters.process ||
      filters.decaf ||
      filters.rating
    )
  );
  const originCounts = countBy((coffee) => splitOrigins(coffee.origin));
  const roasteryCounts = countBy((coffee) => (coffee.roastery ? [coffee.roastery] : []));

  $effect(() => {
    replaceFilters(filters);
  });
  $effect(() => {
    scheduleAnnouncement(filtered.length);
    return () => clearTimeout(announceTimer);
  });

  function countBy(getValues: (coffee: Coffee) => string[]) {
    const counts: Record<string, number> = Object.create(null);
    coffees.forEach((coffee) =>
      getValues(coffee).forEach((item) => {
        const key = item.trim().toLocaleLowerCase('en');
        counts[key] = (counts[key] ?? 0) + 1;
      })
    );
    return counts;
  }
  function countFor(counts: Record<string, number>, item: string) {
    return counts[item.trim().toLocaleLowerCase('en')] ?? 0;
  }
  function scheduleAnnouncement(count: number) {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      announcement = `Showing ${count} of ${coffees.length} coffees`;
    }, 500);
  }
  function reset() {
    filters = { ...emptyFilters };
  }
</script>

<svelte:head><title>Archive — whatsinmygrinder</title></svelte:head>

<main class="page archive" id="main" tabindex="-1">
  <section class="page-title">
    <p class="eyebrow">MY ARCHIVE</p>
    <h1>All coffees</h1>
    <p>A place to remember every origin, process, and cup.</p>
  </section>
  <section class="filters" aria-label="Archive filters">
    <label class="search-field">
      <span aria-hidden="true">⌕</span><input
        bind:value={filters.search}
        placeholder="Search coffee, notes, origin…"
        aria-label="Search the archive"
      />
    </label>
    <label>
      <span>Origin</span><select bind:value={filters.origin}>
        <option value="">All</option>{#each originOptions as item (item)}<option value={item}>
            {item} ({countFor(originCounts, item)})
          </option>{/each}
      </select>
    </label>
    <label>
      <span>Roaster</span><select bind:value={filters.roastery}>
        <option value="">All</option>{#each roasteryOptions as item (item)}<option value={item}>
            {item} ({countFor(roasteryCounts, item)})
          </option>{/each}
      </select>
    </label>
    <label>
      <span>Brew method</span><select bind:value={filters.brewMethod}>
        <option value="">All</option><option value="filter">Filter</option><option value="espresso">Espresso</option><option value="omni">
          Omni
        </option><option value="filter,omni">Filter + Omni</option><option value="espresso,omni">Espresso + Omni</option>
      </select>
    </label>
    <label>
      <span>Roast</span><select bind:value={filters.roast}>
        <option value="">All</option><option value="light">Light</option><option value="medium">Medium</option><option value="dark">
          Dark
        </option>
      </select>
    </label>
    <label>
      <span>Process</span><select bind:value={filters.process}>
        <option value="">All</option>{#each processOptions as item (item)}<option value={item}>{item}</option>{/each}
      </select>
    </label>
    <label>
      <span>Decaf</span><select bind:value={filters.decaf}>
        <option value="">All</option><option value="no">Non-decaf</option><option value="yes">Decaf only</option>
      </select>
    </label>
    <label>
      <span>Rating</span><select bind:value={filters.rating}>
        <option value="">All</option><option value="rated">Rated only</option><option value="unrated">Unrated</option>
      </select>
    </label>
    <label>
      <span>Sort by</span><select bind:value={filters.sort}>
        <option value="date">Date (newest)</option><option value="rating">Rating (highest)</option><option value="name">
          Name (A–Z)
        </option><option value="roastery">Roaster (A–Z)</option>
      </select>
    </label>
  </section>
  <div class="results-bar">
    <p>Showing <strong>{filtered.length}</strong> of {coffees.length} coffees</p>
    {#if activeFilters}<button class="text-link" onclick={reset}>Reset filters <span aria-hidden="true">×</span></button>{/if}
  </div>
  <p class="visually-hidden" aria-live="polite" aria-atomic="true">{announcement}</p>
  {#if filtered.length}
    <h2 class="visually-hidden">Coffee results</h2>
    <div class="coffee-grid">
      {#each filtered as coffee (coffee.slug)}<CoffeeCard {coffee} />{/each}
    </div>
  {:else}<div class="empty-state">
      <p>No coffees match the filters.</p>
      <button class="text-link" onclick={reset}>Clear filters →</button>
    </div>{/if}
</main>
