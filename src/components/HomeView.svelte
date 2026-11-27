<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { Coffee } from '../lib/types';
  import { coffees, splitOrigins, titleCase } from '../lib/coffees';
  import CoffeeCard from './CoffeeCard.svelte';
  import StarRating from './StarRating.svelte';
  export let dev = false;
  const dispatch = createEventDispatcher<{ open: Coffee; navigate: string }>();

  $: rated = coffees.filter((coffee) => coffee.rating !== null).sort((a, b) =>
    (b.rating! - a.rating!) ||
    (b.firstTasted ?? '').localeCompare(a.firstTasted ?? '') ||
    (a.name ?? '').localeCompare(b.name ?? '')
  );
  $: recent = coffees.filter((coffee) => coffee.firstTasted).sort((a, b) =>
    (b.firstTasted ?? '').localeCompare(a.firstTasted ?? '')
  ).slice(0, 6);
  $: roasteries = new Set(coffees.map((coffee) => coffee.roastery?.trim()).filter(Boolean)).size;
  $: origins = new Set(coffees.flatMap((coffee) => splitOrigins(coffee.origin).map((origin) => origin.toLowerCase()))).size;
  $: topRoastery = bestRoastery(rated);
  $: topOrigin = mostFrequent(coffees.flatMap((coffee) => splitOrigins(coffee.origin)));
  $: topProcess = mostFrequent(coffees.map((coffee) => coffee.process)
    .filter((value): value is string => value !== null));

  function mostFrequent(values: string[]): { name: string; count: number } | null {
    const counts = new Map<string, number>();
    values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
    const [name, count] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [];
    return name ? { name, count } : null;
  }

  function bestRoastery(items: Coffee[]) {
    const groups = new Map<string, Coffee[]>();
    items.forEach((coffee) => {
      if (!coffee.roastery) return;
      groups.set(coffee.roastery, [...(groups.get(coffee.roastery) ?? []), coffee]);
    });
    const ranked = [...groups.entries()].map(([name, group]) => {
      const good = group.filter((coffee) => coffee.rating! >= 4);
      return {
        name,
        goodCount: good.length,
        average: group.reduce((sum, coffee) => sum + coffee.rating!, 0) / group.length
      };
    }).sort((a, b) => b.goodCount - a.goodCount || b.average - a.average || a.name.localeCompare(b.name));
    return ranked[0]?.goodCount ? ranked[0] : null;
  }

  function archiveHref(filters: Record<string, string> = {}) {
    const params = new URLSearchParams({ view: 'archive', ...filters });
    return `?${params.toString()}`;
  }
</script>

<main class="page home">
  <section class="stats" aria-label="Statistiche archivio">
    <a class="stat-link" href={archiveHref()}><strong>{coffees.length}</strong><span>caffè in archivio</span></a>
    <a class="stat-link" href={archiveHref({ sort: 'roastery' })}><strong>{roasteries}</strong><span>roastery</span></a>
    <a class="stat-link" href={archiveHref({ sort: 'name' })}><strong>{origins}</strong><span>origini</span></a>
    <a class="stat-link" href={archiveHref({ brewMethod: 'filter,omni' })}><strong>{coffees.filter((coffee) => coffee.brewMethod === 'filter' || coffee.brewMethod === 'omni').length}</strong><span>caffè filtro</span></a>
    <a class="stat-link" href={archiveHref({ brewMethod: 'espresso,omni' })}><strong>{coffees.filter((coffee) => coffee.brewMethod === 'espresso' || coffee.brewMethod === 'omni').length}</strong><span>caffè espresso</span></a>
    <a class="stat-link" href={archiveHref(topRoastery ? { roastery: topRoastery.name } : {})} title="Più caffè con voto almeno 4; a parità, media più alta.">
      <strong class="stat-text">{topRoastery?.name ?? '—'}</strong><span>roastery top</span>
    </a>
    <a class="stat-link" href={archiveHref(topOrigin ? { origin: topOrigin.name } : {})}>
      <strong class="stat-text">{topOrigin?.name ?? '—'}</strong><span>origine top</span>
    </a>
    <a class="stat-link" href={archiveHref(topProcess ? { process: topProcess.name } : {})}>
      <strong class="stat-text">{topProcess?.name ? titleCase(topProcess.name) : '—'}</strong><span>processo top</span>
    </a>
  </section>

  <section class="section ranking">
    <div class="section-heading">
      <div><p class="eyebrow">I PREFERITI</p><h2>Classifica</h2></div>
      <button class="text-link" on:click={() => dispatch('navigate', 'archive')}>Tutti i valutati nell’archivio <span>↗</span></button>
    </div>
    {#if rated.length}
      <div class="ranking-list">
        {#each rated.slice(0, 10) as coffee, index}
          <button class="rank-row" on:click={() => dispatch('open', coffee)}>
            <span class="rank-number">#{String(index + 1).padStart(2, '0')}</span>
            <div class="rank-name"><strong>{coffee.name ?? 'Caffè senza nome'}</strong><span>{coffee.roastery ?? '—'} · {splitOrigins(coffee.origin).join(', ') || 'origine non indicata'}</span></div>
            <span class="rank-notes">{coffee.packageNotes.slice(0, 3).join(' · ')}</span>
            <StarRating rating={coffee.rating} compact />
            <span class="row-arrow">↗</span>
          </button>
        {/each}
      </div>
      {#if rated.length < 10}<p class="quiet-note">La classifica mostra {rated.length} {rated.length === 1 ? 'caffè valutato' : 'caffè valutati'}.</p>{/if}
    {:else}
      <div class="empty-state"><p>Nessun caffè valutato per ora.</p>{#if dev}<button class="text-link" on:click={() => dispatch('navigate', 'editor')}>Aggiungi un voto nell’Editor →</button>{/if}</div>
    {/if}
  </section>

  <section class="section">
    <div class="section-heading">
      <div><p class="eyebrow">APPENA ASSAGGIATI</p><h2>Ultimi caffè</h2></div>
      <button class="text-link" on:click={() => dispatch('navigate', 'archive')}>Vai all’archivio completo <span>→</span></button>
    </div>
    {#if recent.length}
      <div class="coffee-grid recent-grid">
        {#each recent as coffee}<CoffeeCard {coffee} on:open={(event) => dispatch('open', event.detail)} />{/each}
      </div>
    {:else}<p class="quiet-note">Non ci sono ancora date di assaggio nell’archivio.</p>{/if}
  </section>
</main>
