<script lang="ts">
  import type { Coffee } from '../lib/types';
  import { dateLabel, splitOrigins } from '../lib/coffees';
  import StarRating from './StarRating.svelte';
  let { coffee }: { coffee: Coffee } = $props();
</script>

<article class="coffee-card">
  <div class="card-top">
    <span class="roastery">{coffee.roastery ?? 'Unknown roaster'}</span>
    {#if coffee.decaf}<span class="badge decaf">Decaf</span>{/if}
  </div>
  <h3><a class="card-link" href={`#coffee/${coffee.slug}`}>{coffee.name ?? 'Unnamed coffee'}</a></h3>
  <p class="origin">
    {splitOrigins(coffee.origin).join(' · ') || 'Origin not specified'}{coffee.region ? ` / ${coffee.region}` : ''}
  </p>
  {#if coffee.producer}<p class="producer"><span>Producer</span> {coffee.producer}</p>{/if}
  <div class="badges">
    {#if coffee.brewMethod}<span class="badge">{coffee.brewMethod}</span>{/if}
    {#if coffee.roast}<span class="badge">{coffee.roast}</span>{/if}
    {#if coffee.process}<span class="badge">{coffee.process}</span>{/if}
  </div>
  <div class="card-bottom">
    <StarRating rating={coffee.rating} compact />
    <time datetime={coffee.firstTasted ?? undefined}>{dateLabel(coffee.firstTasted)}</time>
  </div>
  {#if coffee.packageNotes.length}
    <div class="notes">
      {#each coffee.packageNotes.slice(0, 4) as note, index (index)}<span>{note}</span>{/each}
    </div>
  {/if}
</article>

<style>
  .coffee-card {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 218px;
    width: 100%;
    padding: 1.15rem;
    text-align: left;
    color: var(--text);
    background: var(--surface-raised);
    border: 1px solid var(--line);
    border-radius: 3px;
    transition:
      border-color 0.15s,
      background 0.15s;
  }
  .coffee-card:hover,
  .coffee-card:focus-within {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--surface-raised) 90%, var(--accent));
  }
  .card-top,
  .card-bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.6rem;
  }
  .roastery {
    color: var(--accent-hot);
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  h3 {
    margin: 0.45rem 0 0.15rem;
    font-family: Georgia, serif;
    font-size: 1.35rem;
    font-weight: 500;
  }
  .card-link {
    color: inherit;
    text-decoration: none;
  }
  .card-link::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 3px;
  }
  .card-link:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
  }
  .origin {
    margin: 0;
    color: var(--text-dim);
    font-size: 0.86rem;
  }
  .producer {
    margin: 0.15rem 0 0;
    color: var(--text-dim);
    font-size: 0.8rem;
  }
  .producer span {
    color: var(--accent-hot);
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin: 0.85rem 0;
  }
  .badge {
    padding: 0.17rem 0.4rem;
    color: var(--text-dim);
    border: 1px solid var(--line);
    border-radius: 2px;
    font-size: 0.67rem;
    text-transform: capitalize;
  }
  .badge.decaf {
    color: var(--accent-hot);
    border-color: var(--accent-deep);
  }
  .card-bottom {
    margin-top: auto;
    padding-top: 0.65rem;
    border-top: 1px solid var(--line);
  }
  time {
    color: var(--text-dim);
    font-size: 0.75rem;
  }
  .notes {
    display: flex;
    gap: 0.35rem;
    flex-wrap: wrap;
    margin-top: 0.7rem;
  }
  .notes span {
    color: var(--text-dim);
    font-size: 0.72rem;
  }
  .notes span + span::before {
    content: '·';
    margin-right: 0.35rem;
    color: var(--accent);
  }
</style>
