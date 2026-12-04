<script lang="ts">
  import { onMount, tick } from 'svelte';
  import type { Coffee } from '../lib/types';
  import { dateLabel, display, durationLabel, splitOrigins, titleCase } from '../lib/coffees';
  import { archiveHref, type ArchiveFilters } from '../lib/archive';
  import StarRating from './StarRating.svelte';

  interface Props {
    coffee: Coffee;
    dev?: boolean;
    onclose?: () => void;
    onedit?: (coffee: Coffee) => void;
    onfilter?: (filters: Partial<ArchiveFilters>) => void;
  }

  let { coffee, dev = false, onclose, onedit, onfilter }: Props = $props();
  let dialog = $state<HTMLElement | null>(null);
  let previousFocus: HTMLElement | null = null;
  let origins = $derived(splitOrigins(coffee.origin));

  function hrefFor(filters: Partial<ArchiveFilters>) {
    return archiveHref(filters);
  }

  function applyFilter(event: MouseEvent, filters: Partial<ArchiveFilters>) {
    if (!onfilter || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onfilter(filters);
  }

  onMount(() => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const body = document.body;
    const scrollY = window.scrollY;
    const previous = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      width: body.style.width
    };
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.width = '100%';
    body.style.overflow = 'hidden';
    dialog?.focus();
    return () => {
      body.style.overflow = previous.overflow;
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.width = previous.width;
      window.scrollTo(0, scrollY);
      const target = previousFocus;
      tick().then(() => target?.focus());
    };
  });

  function focusableElements(): HTMLElement[] {
    if (!dialog) return [];
    return Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => element.offsetParent !== null);
  }

  function trapFocus(event: KeyboardEvent) {
    if (event.key !== 'Tab') return;
    const elements = focusableElements();
    if (!elements.length) {
      event.preventDefault();
      dialog?.focus();
      return;
    }
    const first = elements[0];
    const last = elements[elements.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && onclose?.()} />
<div class="modal-backdrop" role="presentation" onclick={(event) => event.target === event.currentTarget && onclose?.()}>
  <div
    class="coffee-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="coffee-title"
    tabindex="-1"
    bind:this={dialog}
    onkeydown={trapFocus}
  >
    <button class="modal-close" aria-label="Close details" onclick={() => onclose?.()}>×</button>
    <div class="modal-head">
      <p class="eyebrow">
        {#if coffee.roastery}<a
            class="filter-link"
            href={hrefFor({ roastery: coffee.roastery! })}
            aria-label={`Filter by roastery: ${coffee.roastery}`}
            onclick={(event) => applyFilter(event, { roastery: coffee.roastery! })}
          >
            {coffee.roastery}
          </a>{:else}ROASTERY NOT SPECIFIED{/if}{#if coffee.decaf}<a
            class="badge decaf filter-link"
            href={hrefFor({ decaf: 'yes' })}
            aria-label="Show decaf coffees only"
            onclick={(event) => applyFilter(event, { decaf: 'yes' })}
          >
            Decaf
          </a>{/if}
      </p>
      <h2 id="coffee-title">{coffee.name ?? 'Unnamed coffee'}</h2>
      <StarRating rating={coffee.rating} />
    </div>
    <div class="modal-meta">
      <div>
        <span>Origin</span><strong>
          {#each origins as origin, index (index)}<a
              class="filter-link"
              href={hrefFor({ origin })}
              aria-label={`Filter by origin: ${origin}`}
              onclick={(event) => applyFilter(event, { origin })}
            >
              {origin}
            </a>{#if index < origins.length - 1}<span aria-hidden="true">, </span>{/if}{/each}{#if !origins.length}—{/if}
        </strong>
      </div>
      <div>
        <span>Producer</span><strong>
          {#if coffee.producer}<a
              class="filter-link"
              href={hrefFor({ search: coffee.producer! })}
              aria-label={`Search for producer: ${coffee.producer}`}
              onclick={(event) => applyFilter(event, { search: coffee.producer! })}
            >
              {coffee.producer}
            </a>{:else}—{/if}
        </strong>
      </div>
      <div>
        <span>Region</span><strong>
          {#if coffee.region}<a
              class="filter-link"
              href={hrefFor({ search: coffee.region! })}
              aria-label={`Search for region: ${coffee.region}`}
              onclick={(event) => applyFilter(event, { search: coffee.region! })}
            >
              {coffee.region}
            </a>{:else}—{/if}
        </strong>
      </div>
      <div>
        <span>Variety</span><strong>
          {#if coffee.variety}<a
              class="filter-link"
              href={hrefFor({ search: coffee.variety! })}
              aria-label={`Search for variety: ${coffee.variety}`}
              onclick={(event) => applyFilter(event, { search: coffee.variety! })}
            >
              {coffee.variety}
            </a>{:else}—{/if}
        </strong>
      </div>
      <div>
        <span>Process</span><strong>
          {#if coffee.process}<a
              class="filter-link"
              href={hrefFor({ process: coffee.process! })}
              aria-label={`Filter by process: ${coffee.process}`}
              onclick={(event) => applyFilter(event, { process: coffee.process! })}
            >
              {titleCase(coffee.process)}
            </a>{:else}—{/if}
        </strong>
      </div>
      <div>
        <span>Roast</span><strong>
          {#if coffee.roast}<a
              class="filter-link"
              href={hrefFor({ roast: coffee.roast! })}
              aria-label={`Filter by roast: ${coffee.roast}`}
              onclick={(event) => applyFilter(event, { roast: coffee.roast! })}
            >
              {titleCase(coffee.roast)}
            </a>{:else}—{/if}
        </strong>
      </div>
      <div>
        <span>Recommended brew</span><strong>
          {#if coffee.brewMethod}<a
              class="filter-link"
              href={hrefFor({ brewMethod: coffee.brewMethod! })}
              aria-label={`Filter by brew method: ${coffee.brewMethod}`}
              onclick={(event) => applyFilter(event, { brewMethod: coffee.brewMethod! })}
            >
              {titleCase(coffee.brewMethod)}
            </a>{:else}—{/if}
        </strong>
      </div>
      <div><span>Bag size</span><strong>{coffee.weightG ? `${coffee.weightG} g` : '—'}</strong></div>
      <div><span>Tasted on</span><strong>{dateLabel(coffee.firstTasted)}</strong></div>
    </div>
    {#if coffee.description}
      <section class="modal-section">
        <h3 class="eyebrow">DESCRIPTION</h3>
        <p class="my-notes">{coffee.description}</p>
      </section>
    {/if}
    {#if coffee.packageNotes.length}
      <section class="modal-section">
        <h3 class="eyebrow">PACKAGE NOTES</h3>
        <div class="note-chips">
          {#each coffee.packageNotes as note, index (index)}<a
              class="filter-link"
              href={hrefFor({ search: note })}
              aria-label={`Search for note: ${note}`}
              onclick={(event) => applyFilter(event, { search: note })}
            >
              {note}
            </a>{/each}
        </div>
      </section>
    {/if}
    {#if coffee.myNotes}
      <section class="modal-section">
        <h3 class="eyebrow">MY NOTES</h3>
        <p class="my-notes">{coffee.myNotes}</p>
      </section>
    {/if}
    {#if coffee.brews.length}
      <section class="modal-section">
        <h3 class="eyebrow">BREWS</h3>
        <div class="brew-table-wrap">
          <table>
            <caption class="visually-hidden">Brews for {coffee.name ?? 'this coffee'}</caption>
            <thead>
              <tr>
                <th scope="col">Date</th><th scope="col">Method</th><th scope="col">Dose</th><th scope="col">Yield</th><th scope="col">
                  Time
                </th><th scope="col">Temp.</th><th scope="col">Grind</th><th scope="col">Notes</th>
              </tr>
            </thead><tbody>
              {#each coffee.brews as brew, index (index)}<tr>
                  <td><time datetime={brew.date ?? undefined}>{dateLabel(brew.date)}</time></td><td>{display(brew.method)}</td><td>
                    {brew.doseG ? `${brew.doseG} g` : '—'}
                  </td><td>{brew.yieldG ? `${brew.yieldG} g` : '—'}</td><td>{durationLabel(brew.timeS)}</td><td>
                    {brew.tempC ? `${brew.tempC}°C` : '—'}
                  </td><td>{display(brew.grind)}</td><td>{display(brew.notes)}</td>
                </tr>{/each}
            </tbody>
          </table>
        </div>
      </section>
    {/if}
    <footer class="modal-footer">
      {#if coffee.link}<a class="button-link" href={coffee.link} target="_blank" rel="noopener noreferrer">
          View shop page <span aria-hidden="true">↗</span>
        </a>{/if}
      {#if dev}<button class="button-primary" onclick={() => onedit?.(coffee)}>Edit in Editor</button>{/if}
    </footer>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    z-index: 100;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 1.5rem;
    background: rgb(0 0 0 / 0.76);
  }
  .coffee-modal {
    position: relative;
    width: min(760px, 100%);
    max-height: min(88vh, 900px);
    overflow: auto;
    padding: clamp(1.3rem, 4vw, 2.6rem);
    color: var(--text);
    background: var(--surface-raised);
    border: 1px solid var(--line-strong);
  }
  .modal-close {
    position: absolute;
    top: 0.75rem;
    right: 1rem;
    border: 0;
    padding: 0.2rem 0.4rem;
    color: var(--text-dim);
    background: transparent;
    font-size: 2rem;
    line-height: 1;
    cursor: pointer;
  }
  .modal-head {
    padding: 0 2rem 1.5rem 0;
    border-bottom: 1px solid var(--line);
  }
  .modal-head .eyebrow {
    display: flex;
    align-items: center;
    gap: 0.7rem;
  }
  .filter-link {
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
  .eyebrow .badge {
    display: inline-block;
    padding: 0.17rem 0.4rem;
    color: var(--accent-hot);
    border: 1px solid var(--accent-deep);
    border-radius: 2px;
    font-size: 0.67rem;
    letter-spacing: normal;
    text-transform: capitalize;
  }
  .eyebrow .badge:hover {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--surface-raised) 80%, var(--accent));
  }
  .modal-head h2 {
    margin: 0.4rem 0 0.7rem;
    font:
      500 clamp(2rem, 6vw, 3rem)/1.05 Georgia,
      serif;
  }
  .modal-meta {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1.25rem 1rem;
    padding: 1.5rem 0;
    border-bottom: 1px solid var(--line);
  }
  .modal-meta div {
    display: grid;
    gap: 0.3rem;
    min-width: 0;
  }
  .modal-meta span {
    color: var(--text-dim);
    font-size: 0.7rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .modal-meta strong {
    overflow-wrap: anywhere;
    font-size: 0.92rem;
    font-weight: 500;
  }
  .modal-section {
    padding-top: 1.3rem;
  }
  .note-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }
  .note-chips a {
    padding: 0.35rem 0.55rem;
    border: 1px solid var(--line);
    color: var(--accent-hot);
    font-size: 0.8rem;
  }
  .note-chips a:hover {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--surface-raised) 80%, var(--accent));
  }
  .my-notes {
    color: var(--text-dim);
    line-height: 1.65;
    white-space: pre-wrap;
  }
  .brew-table-wrap {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.8rem;
  }
  th,
  td {
    padding: 0.55rem 0.6rem;
    text-align: left;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }
  th {
    color: var(--text-dim);
    font-size: 0.68rem;
    font-weight: 500;
    text-transform: uppercase;
  }
  .modal-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 0.7rem;
    margin-top: 1.7rem;
  }
  @media (max-width: 620px) {
    .modal-backdrop {
      padding: 0;
    }
    .coffee-modal {
      height: 100%;
      max-height: none;
      border: 0;
      padding: 3.2rem 1.2rem 1.5rem;
    }
    .modal-meta {
      grid-template-columns: repeat(2, 1fr);
    }
  }
</style>
