<script lang="ts">
  import type { Coffee } from '../lib/types';
  import { dateLabel, splitOrigins } from '../lib/coffees';
  import { archiveHref, type ArchiveFilters } from '../lib/archive';
  import StarRating from './StarRating.svelte';

  interface Props {
    coffee: Coffee;
    baseFilters?: Partial<ArchiveFilters>;
    onfilter?: (filters: Partial<ArchiveFilters>) => void;
  }

  let { coffee, baseFilters, onfilter }: Props = $props();
  let origins = $derived(splitOrigins(coffee.origin));

  function hrefFor(filters: Partial<ArchiveFilters>) {
    return archiveHref({ ...baseFilters, ...filters });
  }

  function applyFilter(event: MouseEvent, filters: Partial<ArchiveFilters>) {
    if (!onfilter || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onfilter(filters);
  }
</script>

<article class="coffee-card">
  <div class="card-top">
    {#if coffee.roastery}
      <a
        class="roastery filter-link"
        href={hrefFor({ roastery: coffee.roastery! })}
        aria-label={`Filter by roastery: ${coffee.roastery}`}
        onclick={(event) => applyFilter(event, { roastery: coffee.roastery! })}
      >
        {coffee.roastery}
      </a>
    {:else}
      <span class="roastery">Unknown roaster</span>
    {/if}
    {#if coffee.decaf}<a
        class="badge decaf filter-link"
        href={hrefFor({ decaf: 'yes' })}
        aria-label="Show decaf coffees only"
        onclick={(event) => applyFilter(event, { decaf: 'yes' })}
      >
        Decaf
      </a>{/if}
  </div>
  <h3><a class="card-link" href={`#coffee/${coffee.slug}`}>{coffee.name ?? 'Unnamed coffee'}</a></h3>
  <p class="origin">
    {#each origins as origin, index (index)}<a
        class="filter-link"
        href={hrefFor({ origin })}
        aria-label={`Filter by origin: ${origin}`}
        onclick={(event) => applyFilter(event, { origin })}
      >
        {origin}
      </a>{#if index < origins.length - 1}<span aria-hidden="true"> · </span>{/if}{/each}{#if origins.length && coffee.region}<span
        aria-hidden="true"
      >
        /
      </span>{/if}{#if coffee.region}<a
        class="filter-link"
        href={hrefFor({ search: coffee.region! })}
        aria-label={`Search for region: ${coffee.region}`}
        onclick={(event) => applyFilter(event, { search: coffee.region! })}
      >
        {coffee.region}
      </a>{/if}{#if !origins.length && !coffee.region}Origin not specified{/if}
  </p>
  {#if coffee.producer}<p class="producer">
      <span>Producer</span>
      <a
        class="filter-link"
        href={hrefFor({ search: coffee.producer! })}
        aria-label={`Search for producer: ${coffee.producer}`}
        onclick={(event) => applyFilter(event, { search: coffee.producer! })}
      >
        {coffee.producer}
      </a>
    </p>{/if}
  <div class="badges">
    {#if coffee.brewMethod}<a
        class="badge filter-link"
        href={hrefFor({ brewMethod: coffee.brewMethod! })}
        aria-label={`Filter by brew method: ${coffee.brewMethod}`}
        onclick={(event) => applyFilter(event, { brewMethod: coffee.brewMethod! })}
      >
        {coffee.brewMethod}
      </a>{/if}
    {#if coffee.roast}<a
        class="badge filter-link"
        href={hrefFor({ roast: coffee.roast! })}
        aria-label={`Filter by roast: ${coffee.roast}`}
        onclick={(event) => applyFilter(event, { roast: coffee.roast! })}
      >
        {coffee.roast}
      </a>{/if}
    {#if coffee.process}<a
        class="badge filter-link"
        href={hrefFor({ process: coffee.process! })}
        aria-label={`Filter by process: ${coffee.process}`}
        onclick={(event) => applyFilter(event, { process: coffee.process! })}
      >
        {coffee.process}
      </a>{/if}
  </div>
  <div class="card-bottom">
    <StarRating rating={coffee.rating} compact />
    <time datetime={coffee.firstTasted ?? undefined}>{dateLabel(coffee.firstTasted)}</time>
  </div>
  {#if coffee.packageNotes.length}
    <div class="notes">
      {#each coffee.packageNotes.slice(0, 4) as note, index (index)}{#if index > 0}<span aria-hidden="true">·</span>{/if}<a
          class="filter-link"
          href={hrefFor({ search: note })}
          aria-label={`Search for note: ${note}`}
          onclick={(event) => applyFilter(event, { search: note })}
        >
          {note}
        </a>{/each}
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
    text-decoration: none;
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
  .filter-link {
    position: relative;
    z-index: 1;
    color: inherit;
    text-decoration: none;
    border-bottom: 1px solid transparent;
    transition:
      color 0.15s,
      border-color 0.15s,
      background 0.15s;
  }
  .filter-link:hover {
    color: var(--accent-hot);
    border-bottom-color: currentColor;
  }
  .filter-link:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
    color: var(--accent-hot);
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
  .badge.filter-link:hover {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--surface-raised) 80%, var(--accent));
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
  .notes a,
  .notes span {
    color: var(--text-dim);
    font-size: 0.72rem;
  }
  .notes span {
    color: var(--accent);
  }
</style>
