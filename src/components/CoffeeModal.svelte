<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { Coffee } from '../lib/types';
  import { dateLabel, display, titleCase } from '../lib/coffees';
  import StarRating from './StarRating.svelte';
  export let coffee: Coffee;
  export let dev = false;
  const dispatch = createEventDispatcher<{ close: void; edit: Coffee }>();
</script>

<svelte:window on:keydown={(event) => event.key === 'Escape' && dispatch('close')} />
<div class="modal-backdrop" role="presentation" on:click={(event) => event.target === event.currentTarget && dispatch('close')}>
  <div class="coffee-modal" role="dialog" aria-modal="true" aria-labelledby="coffee-title" tabindex="-1">
    <button class="modal-close" aria-label="Close details" on:click={() => dispatch('close')}>×</button>
    <div class="modal-head">
      <p class="eyebrow">{coffee.roastery ?? 'ROASTERY NOT SPECIFIED'}{#if coffee.decaf}<span class="badge decaf">Decaf</span>{/if}</p>
      <h2 id="coffee-title">{coffee.name ?? 'Unnamed coffee'}</h2>
      <StarRating rating={coffee.rating} />
    </div>
    <div class="modal-meta">
      <div><span>Origin</span><strong>{display(coffee.origin)}</strong></div>
      <div><span>Region</span><strong>{display(coffee.region)}</strong></div>
      <div><span>Variety</span><strong>{display(coffee.variety)}</strong></div>
      <div><span>Process</span><strong>{titleCase(coffee.process)}</strong></div>
      <div><span>Roast</span><strong>{titleCase(coffee.roast)}</strong></div>
      <div><span>Recommended brew</span><strong>{titleCase(coffee.brewMethod)}</strong></div>
      <div><span>Bag size</span><strong>{coffee.weightG ? `${coffee.weightG} g` : '—'}</strong></div>
      <div><span>Tasted on</span><strong>{dateLabel(coffee.firstTasted)}</strong></div>
    </div>
    {#if coffee.description}
      <section class="modal-section"><p class="eyebrow">DESCRIPTION</p><p class="my-notes">{coffee.description}</p></section>
    {/if}
    {#if coffee.packageNotes.length}
      <section class="modal-section"><p class="eyebrow">PACKAGE NOTES</p><div class="note-chips">{#each coffee.packageNotes as note}<span>{note}</span>{/each}</div></section>
    {/if}
    {#if coffee.myNotes}
      <section class="modal-section"><p class="eyebrow">MY NOTES</p><p class="my-notes">{coffee.myNotes}</p></section>
    {/if}
    {#if coffee.brews.length}
      <section class="modal-section"><p class="eyebrow">BREWS</p><div class="brew-table-wrap"><table><thead><tr><th>Date</th><th>Method</th><th>Dose</th><th>Yield</th><th>Time</th><th>Temp.</th><th>Grind</th><th>Notes</th></tr></thead><tbody>
        {#each coffee.brews as brew}<tr><td>{dateLabel(brew.date)}</td><td>{display(brew.method)}</td><td>{brew.doseG ? `${brew.doseG} g` : '—'}</td><td>{brew.yieldG ? `${brew.yieldG} g` : '—'}</td><td>{brew.timeS ? `${brew.timeS}s` : '—'}</td><td>{brew.tempC ? `${brew.tempC}°C` : '—'}</td><td>{display(brew.grind)}</td><td>{display(brew.notes)}</td></tr>{/each}
      </tbody></table></div></section>
    {/if}
    <footer class="modal-footer">
      {#if coffee.link}<a class="button-link" href={coffee.link} target="_blank" rel="noopener noreferrer">View shop page ↗</a>{/if}
      {#if dev}<button class="button-primary" on:click={() => dispatch('edit', coffee)}>Edit in Editor</button>{/if}
    </footer>
  </div>
</div>

<style>
  .modal-backdrop { position: fixed; z-index: 100; inset: 0; display: grid; place-items: center; padding: 1.5rem; background: rgb(0 0 0 / .76); }
  .coffee-modal { position: relative; width: min(760px, 100%); max-height: min(88vh, 900px); overflow: auto; padding: clamp(1.3rem, 4vw, 2.6rem); color: var(--text); background: var(--surface-raised); border: 1px solid var(--line-strong); }
  .modal-close { position: absolute; top: .75rem; right: 1rem; border: 0; padding: .2rem .4rem; color: var(--text-dim); background: transparent; font-size: 2rem; line-height: 1; cursor: pointer; }
  .modal-head { padding: 0 2rem 1.5rem 0; border-bottom: 1px solid var(--line); }
  .modal-head .eyebrow { display: flex; align-items: center; gap: .7rem; }
  .modal-head h2 { margin: .4rem 0 .7rem; font: 500 clamp(2rem, 6vw, 3rem)/1.05 Georgia, serif; }
  .modal-meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.25rem 1rem; padding: 1.5rem 0; border-bottom: 1px solid var(--line); }
  .modal-meta div { display: grid; gap: .3rem; min-width: 0; }
  .modal-meta span { color: var(--text-dim); font-size: .7rem; letter-spacing: .08em; text-transform: uppercase; }
  .modal-meta strong { overflow-wrap: anywhere; font-size: .92rem; font-weight: 500; }
  .modal-section { padding-top: 1.3rem; }
  .note-chips { display: flex; flex-wrap: wrap; gap: .45rem; }
  .note-chips span { padding: .35rem .55rem; border: 1px solid var(--line); color: var(--accent-hot); font-size: .8rem; }
  .my-notes { color: var(--text-dim); line-height: 1.65; white-space: pre-wrap; }
  .brew-table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: .8rem; }
  th, td { padding: .55rem .6rem; text-align: left; border-bottom: 1px solid var(--line); white-space: nowrap; }
  th { color: var(--text-dim); font-size: .68rem; font-weight: 500; text-transform: uppercase; }
  .modal-footer { display: flex; flex-wrap: wrap; gap: .7rem; margin-top: 1.7rem; }
  @media (max-width: 620px) { .modal-backdrop { padding: 0; } .coffee-modal { height: 100%; max-height: none; border: 0; padding: 3.2rem 1.2rem 1.5rem; } .modal-meta { grid-template-columns: repeat(2, 1fr); } }
</style>
