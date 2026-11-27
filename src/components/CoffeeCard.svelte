<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { Coffee } from '../lib/types';
  import { dateLabel, splitOrigins } from '../lib/coffees';
  import StarRating from './StarRating.svelte';
  export let coffee: Coffee;
  const dispatch = createEventDispatcher<{ open: Coffee }>();
</script>

<button class="coffee-card" on:click={() => dispatch('open', coffee)} aria-label={`Apri ${coffee.name ?? 'caffè'}`}>
  <div class="card-top">
    <span class="roastery">{coffee.roastery ?? 'Torrefattore sconosciuto'}</span>
    {#if coffee.decaf}<span class="badge decaf">Decaf</span>{/if}
  </div>
  <h3>{coffee.name ?? 'Caffè senza nome'}</h3>
  <p class="origin">{splitOrigins(coffee.origin).join(' · ') || 'Origine non indicata'}{#if coffee.region}<span> / {coffee.region}</span>{/if}</p>
  <div class="badges">
    {#if coffee.brewMethod}<span class="badge">{coffee.brewMethod}</span>{/if}
    {#if coffee.roast}<span class="badge">{coffee.roast}</span>{/if}
    {#if coffee.process}<span class="badge">{coffee.process}</span>{/if}
  </div>
  <div class="card-bottom">
    <StarRating rating={coffee.rating} compact />
    <time>{dateLabel(coffee.firstTasted)}</time>
  </div>
  {#if coffee.packageNotes.length}
    <div class="notes">{#each coffee.packageNotes.slice(0, 4) as note}<span>{note}</span>{/each}</div>
  {/if}
</button>

<style>
  .coffee-card { display: flex; flex-direction: column; min-height: 218px; width: 100%; padding: 1.15rem; text-align: left; color: var(--text); background: var(--surface-raised); border: 1px solid var(--line); border-radius: 3px; cursor: pointer; transition: border-color .15s, background .15s; }
  .coffee-card:hover, .coffee-card:focus-visible { border-color: var(--accent); background: color-mix(in srgb, var(--surface-raised) 90%, var(--accent)); outline: none; }
  .card-top, .card-bottom { display: flex; justify-content: space-between; align-items: center; gap: .6rem; }
  .roastery { color: var(--accent-hot); font-size: .72rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
  h3 { margin: .45rem 0 .15rem; font-family: Georgia, serif; font-size: 1.35rem; font-weight: 500; }
  .origin { margin: 0; color: var(--text-dim); font-size: .86rem; }
  .origin span { color: var(--text-dim); }
  .badges { display: flex; flex-wrap: wrap; gap: .35rem; margin: .85rem 0; }
  .badge { padding: .17rem .4rem; color: var(--text-dim); border: 1px solid var(--line); border-radius: 2px; font-size: .67rem; text-transform: capitalize; }
  .badge.decaf { color: var(--accent-hot); border-color: var(--accent-deep); }
  .card-bottom { margin-top: auto; padding-top: .65rem; border-top: 1px solid var(--line); }
  time { color: var(--text-dim); font-size: .75rem; }
  .notes { display: flex; gap: .35rem; flex-wrap: wrap; margin-top: .7rem; }
  .notes span { color: var(--text-dim); font-size: .72rem; }
  .notes span + span::before { content: '·'; margin-right: .35rem; color: var(--accent); }
</style>
