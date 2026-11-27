<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { Coffee } from '../lib/types';
  import { coffees, splitOrigins } from '../lib/coffees';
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
  $: topOrigin = mostFrequent(coffees.flatMap((coffee) => splitOrigins(coffee.origin)));
  $: topRoastery = mostFrequent(coffees.map((coffee) => coffee.roastery).filter((value): value is string => Boolean(value)));

  function mostFrequent(values: string[]): string {
    const counts = new Map<string, number>();
    values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? '—';
  }
</script>

<main class="page home">
  <section class="stats" aria-label="Statistiche archivio">
    <div><strong>{coffees.length}</strong><span>caffè assaggiati</span></div>
    <div><strong>{roasteries}</strong><span>torrefattori</span></div>
    <div><strong>{origins}</strong><span>origini distinte</span></div>
    <div><strong class="stat-text">{topOrigin}</strong><span>origine più bevuta</span></div>
    <div><strong class="stat-text">{topRoastery}</strong><span>torrefattore più frequente</span></div>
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
