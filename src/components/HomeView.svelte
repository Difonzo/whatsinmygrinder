<script lang="ts">
  import { coffees, dateLabel, splitOrigins } from '../lib/coffees';
  import { archiveHref, type ArchiveFilters } from '../lib/archive';
  import { buildHomeStats, nowCoffee, rankingCoffees, ratingDistribution, recentCoffees, tastingTimeline } from '../lib/home';
  import { siteConfig } from '../lib/site-config';
  import { navigate } from '../lib/router';
  import CoffeeCard from './CoffeeCard.svelte';
  import StarRating from './StarRating.svelte';
  let { dev = false }: { dev?: boolean } = $props();

  const stats = buildHomeStats(coffees, siteConfig.home.stats);
  const now = nowCoffee(coffees, siteConfig.home.now);
  const ranking = rankingCoffees(coffees, siteConfig.home.ranking.slugs, siteConfig.home.ranking.limit);
  const recent = recentCoffees(coffees, siteConfig.home.recent.limit);
  const ratingBuckets = ratingDistribution(coffees);
  const ratingCount = ratingBuckets.reduce((sum, bucket) => sum + bucket.count, 0);
  const ratingMax = Math.max(...ratingBuckets.map((bucket) => bucket.count), 1);
  const averageRating = ratingCount
    ? (ratingBuckets.reduce((sum, bucket) => sum + bucket.rating * bucket.count, 0) / ratingCount).toFixed(1)
    : '—';
  const timeline = tastingTimeline(coffees, 12);
  const timelineMax = Math.max(...timeline.map((month) => month.count), 1);
  const timelineTotal = timeline.reduce((sum, month) => sum + month.count, 0);
  const timelineAverage = timeline.length ? (timelineTotal / timeline.length).toFixed(1) : '0';
  const latestTasting = recentCoffees(coffees, 1)[0] ?? null;

  function openArchive(event: MouseEvent, filters: Partial<ArchiveFilters> = {}) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate('archive', filters);
  }
</script>

<svelte:head><title>Ranking — whatsinmygrinder</title></svelte:head>

<main class="page home" id="main" tabindex="-1">
  {#if now}
    <a class="now-hero" href={`#coffee/${now.slug}`}>
      <div class="now-copy">
        <p class="eyebrow">NOW IN THE GRINDER</p>
        <h1>{now.name ?? 'Unnamed coffee'}</h1>
        <p class="now-meta">
          {now.roastery ?? '—'}{now.producer ? ` · ${now.producer}` : ''} · {splitOrigins(now.origin).join(', ') || 'origin not specified'}
        </p>
        {#if now.packageNotes.length}
          <p class="now-notes">{now.packageNotes.slice(0, 4).join(' · ')}</p>
        {/if}
      </div>
      <div class="now-aside">
        <StarRating rating={now.rating} />
        <p class="now-date">Tasted {dateLabel(now.firstTasted)}</p>
        <span class="now-cta">View details <span aria-hidden="true">→</span></span>
      </div>
    </a>
  {:else}
    <h1 class="visually-hidden">Coffee journal</h1>
  {/if}

  {#if stats.length}
    <section class="stats" aria-label="Archive statistics">
      {#each stats as stat (stat.id)}
        <a class="stat-link" href={archiveHref(stat.filters)} onclick={(event) => openArchive(event, stat.filters)} title={stat.title}>
          <strong class:stat-text={stat.text}>{stat.value}</strong><span>{stat.label}</span>
        </a>
      {/each}
    </section>
  {/if}

  {#if ratingCount || timeline.length}
    <section class="section insights" aria-label="Archive insights">
      {#if ratingCount}
        <div class="insight-panel">
          <div class="insight-heading">
            <div>
              <p class="eyebrow">RATINGS</p>
              <h2>Rating distribution</h2>
            </div>
            <p class="insight-total">{ratingCount} coffees</p>
          </div>
          <div class="rating-chart">
            {#each ratingBuckets as bucket (bucket.rating)}
              {#if bucket.count}
                <a
                  class="rating-column"
                  href={archiveHref({ rating: String(bucket.rating) })}
                  onclick={(event) => openArchive(event, { rating: String(bucket.rating) })}
                  title={`${bucket.count} ${bucket.count === 1 ? 'coffee' : 'coffees'} rated ${bucket.label}`}
                >
                  <span class="rating-count">{bucket.count}</span>
                  <span class="rating-track">
                    <span class="rating-bar" style={`height: ${Math.max(4, (bucket.count / ratingMax) * 100)}%`}></span>
                  </span>
                  <span class="rating-label">{bucket.label}</span>
                  <span class="visually-hidden"> coffees rated out of 5</span>
                </a>
              {:else}
                <div class="rating-column is-empty" title={`No coffees rated ${bucket.label}`} aria-hidden="true">
                  <span class="rating-count"></span>
                  <span class="rating-track"><span class="rating-bar zero" style="height: 2%"></span></span>
                  <span class="rating-label">{bucket.label}</span>
                </div>
              {/if}
            {/each}
          </div>
          <p class="insight-note">Average {averageRating} out of 5.</p>
        </div>
      {/if}
      {#if timeline.length}
        <div class="insight-panel">
          <div class="insight-heading">
            <div>
              <p class="eyebrow">TIME</p>
              <h2>Tasting timeline</h2>
            </div>
            <p class="insight-total">Last {timeline.length} months</p>
          </div>
          <ul class="timeline-list">
            {#each timeline as month (month.key)}
              <li>
                {#if month.count}
                  <a
                    class="timeline-row"
                    href={archiveHref({ month: month.key })}
                    onclick={(event) => openArchive(event, { month: month.key })}
                    title={`${month.label}: ${month.count} ${month.count === 1 ? 'coffee' : 'coffees'}`}
                  >
                    <span class="timeline-month">{month.label}</span>
                    <span class="timeline-track">
                      <span class="timeline-bar" style={`width: ${Math.max(3, (month.count / timelineMax) * 100)}%`}></span>
                    </span>
                    <span class="timeline-count">{month.count}</span>
                    <span class="visually-hidden"> coffees tasted</span>
                  </a>
                {:else}
                  <span class="timeline-row is-empty" title={`No coffees tasted in ${month.label}`} aria-hidden="true">
                    <span class="timeline-month">{month.label}</span>
                    <span class="timeline-track"></span>
                    <span class="timeline-count">0</span>
                  </span>
                {/if}
              </li>
            {/each}
          </ul>
          <p class="insight-note">
            {timelineTotal} coffees · {timelineAverage} per month{latestTasting
              ? ` · last tasted ${dateLabel(latestTasting.firstTasted)}`
              : ''}.
          </p>
        </div>
      {/if}
    </section>
  {/if}

  {#if siteConfig.home.ranking.limit > 0}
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
      {#if ranking.length}
        <div class="ranking-list">
          {#each ranking as coffee, index (coffee.slug)}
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
        {#if ranking.length < siteConfig.home.ranking.limit}
          <p class="quiet-note">Showing {ranking.length} {ranking.length === 1 ? 'coffee' : 'coffees'}.</p>
        {/if}
      {:else}
        <div class="empty-state">
          <p>No rated coffees yet.</p>
          {#if dev}<button class="text-link" onclick={() => navigate('editor')}>Add a rating in the Editor →</button>{/if}
        </div>
      {/if}
    </section>
  {/if}

  {#if siteConfig.home.recent.limit > 0}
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
          {#each recent as coffee (coffee.slug)}<CoffeeCard {coffee} onfilter={(filters) => navigate('archive', filters)} />{/each}
        </div>
      {:else}<p class="quiet-note">No tasting dates in the archive yet.</p>{/if}
    </section>
  {/if}
</main>
