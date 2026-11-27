<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { starParts } from '../lib/stars';
  export let rating: number | null = null;
  export let interactive = false;
  export let compact = false;
  const dispatch = createEventDispatcher<{ change: number }>();

  function choose(event: MouseEvent, index: number) {
    if (!interactive) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    dispatch('change', index + (event.clientX - rect.left < rect.width / 2 ? 0.5 : 1));
  }
</script>

<span class:compact class="rating" aria-label={rating === null ? 'Non valutato' : `Voto ${rating} su 5`}>
  <span class="stars">
    {#each starParts(rating) as part, i}
      {#if interactive}
        <button type="button" class:half={part === 'half'} class:empty={part === 'empty'} aria-label={`Imposta ${i + 1} stelle`} on:click={(event) => choose(event, i)}>★</button>
      {:else}
        <span class:half={part === 'half'} class:empty={part === 'empty'} aria-hidden="true">★</span>
      {/if}
    {/each}
  </span>
  {#if rating !== null}<span class="score">{rating.toFixed(1)}</span>{/if}
</span>

<style>
  .rating { display: inline-flex; align-items: center; gap: .45rem; white-space: nowrap; }
  .stars { display: inline-flex; color: var(--accent); letter-spacing: .08em; }
  .stars span, .stars button { font-size: 1rem; line-height: 1; }
  .stars button { padding: 0; border: 0; background: none; color: var(--accent); cursor: pointer; }
  .stars .empty { color: var(--line-strong); }
  .stars .half { background: linear-gradient(90deg, var(--accent) 50%, var(--line-strong) 50%); color: transparent; background-clip: text; }
  .score { color: var(--text); font-size: .86rem; font-variant-numeric: tabular-nums; }
  .compact .stars span, .compact .stars button { font-size: .88rem; }
</style>
