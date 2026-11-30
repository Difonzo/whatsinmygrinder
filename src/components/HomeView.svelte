<script lang="ts">
  import type { Coffee } from '../lib/types';
  import { coffees, splitOrigins, titleCase } from '../lib/coffees';
  import { archiveHref, uniqueStrings, type ArchiveFilters } from '../lib/archive';
  import { navigate } from '../lib/router';
  import CoffeeCard from './CoffeeCard.svelte';
  import StarRating from './StarRating.svelte';
  let { dev = false }: { dev?: boolean } = $props();

  const rated = coffees
    .filter((coffee) => coffee.rating !== null)
    .sort(
      (a, b) =>
        b.rating! - a.rating! || (b.firstTasted ?? '').localeCompare(a.firstTasted ?? '') || (a.name ?? '').localeCompare(b.name ?? '')
    );
  const recent = coffees
    .filter((coffee) => coffee.firstTasted)
    .sort((a, b) => (b.firstTasted ?? '').localeCompare(a.firstTasted ?? ''))
    .slice(0, 6);
  const roasteries = uniqueStrings(coffees.map((coffee) => coffee.roastery)).length;
  const origins = uniqueStrings(coffees.flatMap((coffee) => splitOrigins(coffee.origin))).length;
  const topRoastery = bestRoastery(rated);
  const topOrigin = mostFrequent(coffees.flatMap((coffee) => splitOrigins(coffee.origin)));
  const topProcess = mostFrequent(coffees.map((coffee) => coffee.process).filter((value): value is string => value !== null));

  function mostFrequent(values: string[]): { name: string; count: number } | null {
    const counts: Record<string, number> = Object.create(null);
    values.forEach((value) => {
      counts[value] = (counts[value] ?? 0) + 1;
    });
    const [name, count] = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [];
    return name ? { name, count } : null;
  }

  function bestRoastery(items: Coffee[]) {
    const groups: Record<string, Coffee[]> = Object.create(null);
    items.forEach((coffee) => {
      if (!coffee.roastery) return;
      groups[coffee.roastery] ??= [];
      groups[coffee.roastery].push(coffee);
    });
    const ranked = Object.entries(groups)
      .map(([name, group]) => {
        const good = group.filter((coffee) => coffee.rating! >= 4);
        return {
          name,
          goodCount: good.length,
          average: group.reduce((sum, coffee) => sum + coffee.rating!, 0) / group.length
        };
      })
      .sort((a, b) => b.goodCount - a.goodCount || b.average - a.average || a.name.localeCompare(b.name));
    return ranked[0]?.goodCount ? ranked[0] : null;
  }

  function openArchive(event: MouseEvent, filters: Partial<ArchiveFilters> = {}) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate('archive', filters);
  }
</script>

<svelte:head><title>Ranking — whatsinmygrinder</title></svelte:head>

<main class="page home" id="main" tabindex="-1">
  <h1 class="visually-hidden">Coffee journal</h1>
  <section class="stats" aria-label="Archive statistics">
    <a class="stat-link" href={archiveHref()} onclick={(event) => openArchive(event)}>
      <strong>{coffees.length}</strong><span>coffees in archive</span>
    </a>
    <a class="stat-link" href={archiveHref({ sort: 'roastery' })} onclick={(event) => openArchive(event, { sort: 'roastery' })}>
      <strong>{roasteries}</strong><span>roasteries</span>
    </a>
    <a class="stat-link" href={archiveHref({ sort: 'name' })} onclick={(event) => openArchive(event, { sort: 'name' })}>
      <strong>{origins}</strong><span>origins</span>
    </a>
    <a
      class="stat-link"
      href={archiveHref({ brewMethod: 'filter,omni' })}
      onclick={(event) => openArchive(event, { brewMethod: 'filter,omni' })}
    >
      <strong>{coffees.filter((coffee) => coffee.brewMethod === 'filter' || coffee.brewMethod === 'omni').length}</strong><span>
        filter coffees
      </span>
    </a>
    <a
      class="stat-link"
      href={archiveHref({ brewMethod: 'espresso,omni' })}
      onclick={(event) => openArchive(event, { brewMethod: 'espresso,omni' })}
    >
      <strong>{coffees.filter((coffee) => coffee.brewMethod === 'espresso' || coffee.brewMethod === 'omni').length}</strong><span>
        espresso coffees
      </span>
    </a>
    <a
      class="stat-link"
      href={archiveHref(topRoastery ? { roastery: topRoastery.name } : {})}
      onclick={(event) => openArchive(event, topRoastery ? { roastery: topRoastery.name } : {})}
      title="Most coffees rated 4 or higher; ties go to the higher average."
    >
      <strong class="stat-text">{topRoastery?.name ?? '—'}</strong><span>top roastery</span>
    </a>
    <a
      class="stat-link"
      href={archiveHref(topOrigin ? { origin: topOrigin.name } : {})}
      onclick={(event) => openArchive(event, topOrigin ? { origin: topOrigin.name } : {})}
    >
      <strong class="stat-text">{topOrigin?.name ?? '—'}</strong><span>top origin</span>
    </a>
    <a
      class="stat-link"
      href={archiveHref(topProcess ? { process: topProcess.name } : {})}
      onclick={(event) => openArchive(event, topProcess ? { process: topProcess.name } : {})}
    >
      <strong class="stat-text">{topProcess?.name ? titleCase(topProcess.name) : '—'}</strong><span>top process</span>
    </a>
  </section>

  <section class="section ranking">
    <div class="section-heading">
      <div>
        <p class="eyebrow">FAVOURITES</p>
        <h2>Ranking</h2>
      </div>
      <button class="text-link" onclick={() => navigate('archive')}>
        All rated coffees in the archive <span aria-hidden="true">↗</span>
      </button>
    </div>
    {#if rated.length}
      <div class="ranking-list">
        {#each rated.slice(0, 10) as coffee, index (coffee.slug)}
          <a class="rank-row" href={`#coffee/${coffee.slug}`}>
            <span class="rank-number">#{String(index + 1).padStart(2, '0')}</span>
            <div class="rank-name">
              <strong>{coffee.name ?? 'Unnamed coffee'}</strong><span>
                {coffee.roastery ?? '—'}{coffee.producer ? ` · ${coffee.producer}` : ''} · {splitOrigins(coffee.origin).join(', ') ||
                  'origin not specified'}
              </span>
            </div>
            <span class="rank-notes">{coffee.packageNotes.slice(0, 3).join(' · ')}</span>
            <StarRating rating={coffee.rating} compact />
            <span class="row-arrow" aria-hidden="true">↗</span>
          </a>
        {/each}
      </div>
      {#if rated.length < 10}<p class="quiet-note">Showing {rated.length} {rated.length === 1 ? 'rated coffee' : 'rated coffees'}.</p>{/if}
    {:else}
      <div class="empty-state">
        <p>No rated coffees yet.</p>
        {#if dev}<button class="text-link" onclick={() => navigate('editor')}>Add a rating in the Editor →</button>{/if}
      </div>
    {/if}
  </section>

  <section class="section">
    <div class="section-heading">
      <div>
        <p class="eyebrow">RECENTLY TASTED</p>
        <h2>Latest coffees</h2>
      </div>
      <button class="text-link" onclick={() => navigate('archive')}>Go to the full archive <span aria-hidden="true">→</span></button>
    </div>
    {#if recent.length}
      <div class="coffee-grid recent-grid">
        {#each recent as coffee (coffee.slug)}<CoffeeCard {coffee} />{/each}
      </div>
    {:else}<p class="quiet-note">No tasting dates in the archive yet.</p>{/if}
  </section>
</main>
