<script lang="ts">
  import { onMount, tick } from 'svelte';
  import type { Coffee } from '../lib/types';
  import { dateLabel, display, durationLabel, titleCase } from '../lib/coffees';
  import StarRating from './StarRating.svelte';

  interface Props {
    coffee: Coffee;
    dev?: boolean;
    onclose?: () => void;
    onedit?: (coffee: Coffee) => void;
  }

  let { coffee, dev = false, onclose, onedit }: Props = $props();
  let dialog = $state<HTMLElement | null>(null);
  let previousFocus: HTMLElement | null = null;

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
        {coffee.roastery ?? 'ROASTERY NOT SPECIFIED'}{#if coffee.decaf}<span class="badge decaf">Decaf</span>{/if}
      </p>
      <h2 id="coffee-title">{coffee.name ?? 'Unnamed coffee'}</h2>
      <StarRating rating={coffee.rating} />
    </div>
    <div class="modal-meta">
      <div><span>Origin</span><strong>{display(coffee.origin)}</strong></div>
      <div><span>Producer</span><strong>{display(coffee.producer)}</strong></div>
      <div><span>Region</span><strong>{display(coffee.region)}</strong></div>
      <div><span>Variety</span><strong>{display(coffee.variety)}</strong></div>
      <div><span>Process</span><strong>{titleCase(coffee.process)}</strong></div>
      <div><span>Roast</span><strong>{titleCase(coffee.roast)}</strong></div>
      <div><span>Recommended brew</span><strong>{titleCase(coffee.brewMethod)}</strong></div>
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
          {#each coffee.packageNotes as note, index (index)}<span>{note}</span>{/each}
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
  .note-chips span {
    padding: 0.35rem 0.55rem;
    border: 1px solid var(--line);
    color: var(--accent-hot);
    font-size: 0.8rem;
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
