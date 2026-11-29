<script lang="ts">
  import { starParts } from '../lib/stars';

  interface Props {
    rating?: number | null;
    interactive?: boolean;
    compact?: boolean;
    label?: string;
    onchange?: (rating: number) => void;
  }

  let { rating = null, interactive = false, compact = false, label = 'Rating', onchange }: Props = $props();
  let parts = $derived(starParts(rating));

  function choose(event: MouseEvent) {
    if (!interactive) return;
    const root = event.currentTarget as HTMLElement;
    const stars = root.querySelector('.stars');
    if (!stars) return;
    const starElements = Array.from(stars.children) as HTMLElement[];
    if (!starElements.length) return;
    const bounds = stars.getBoundingClientRect();
    const x = event.clientX;
    if (x < bounds.left || x > bounds.right) return;
    let index = starElements.findIndex((star) => x < star.getBoundingClientRect().right);
    if (index === -1) index = starElements.length - 1;
    const rect = starElements[index].getBoundingClientRect();
    const offset = x - rect.left;
    root.focus();
    onchange?.(offset < 0 ? index : index + (offset < rect.width / 2 ? 0.5 : 1));
  }

  function handleKeydown(event: KeyboardEvent) {
    const current = rating ?? 0;
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'PageUp') {
      next = Math.min(5, current + 0.5);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown' || event.key === 'PageDown') {
      next = Math.max(0.5, current - 0.5);
    } else if (event.key === 'Home') {
      next = 0.5;
    } else if (event.key === 'End') {
      next = 5;
    }
    if (next === null) return;
    event.preventDefault();
    onchange?.(next);
  }
</script>

{#if interactive}
  <span
    class:compact
    class="rating"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin="0.5"
    aria-valuemax="5"
    aria-valuenow={rating === null ? 0.5 : Math.max(0.5, rating)}
    aria-valuetext={rating === null ? 'Not rated' : `${rating} out of 5`}
    onclick={choose}
    onkeydown={handleKeydown}
  >
    <span class="stars" aria-hidden="true">
      {#each parts as part, index (index)}<span class:half={part === 'half'} class:empty={part === 'empty'}>★</span>{/each}
    </span>
    {#if rating !== null}<span class="score" aria-hidden="true">{rating.toFixed(1)}</span>{/if}
  </span>
{:else}
  <span class:compact class="rating" role="img" aria-label={rating === null ? 'Not rated' : `Rated ${rating} out of 5`}>
    <span class="stars" aria-hidden="true">
      {#each parts as part, index (index)}<span class:half={part === 'half'} class:empty={part === 'empty'}>★</span>{/each}
    </span>
    {#if rating !== null}<span class="score" aria-hidden="true">{rating.toFixed(1)}</span>{/if}
  </span>
{/if}

<style>
  .rating {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    white-space: nowrap;
  }
  .rating[role='slider'] {
    user-select: none;
  }
  .rating[role='slider'] .stars {
    cursor: pointer;
  }
  .rating[role='slider']:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .stars {
    display: inline-flex;
    color: var(--accent);
    letter-spacing: 0.08em;
  }
  .stars span {
    font-size: 1.25rem;
    line-height: 1;
  }
  .rating[role='slider'] .stars span {
    display: inline-grid;
    place-items: center;
    min-width: 1.85rem;
    min-height: 1.85rem;
    font-size: 1.35rem;
  }
  .stars .empty {
    color: var(--line-strong);
  }
  .stars .half {
    background: linear-gradient(90deg, var(--accent) 50%, var(--line-strong) 50%);
    color: transparent;
    background-clip: text;
  }
  .score {
    color: var(--text);
    font-size: 0.86rem;
    font-variant-numeric: tabular-nums;
  }
  .compact .stars span {
    font-size: 1.05rem;
  }
</style>
