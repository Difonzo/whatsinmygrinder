import { get, writable } from 'svelte/store';
import { archiveHref, emptyFilters, readFilters, type ArchiveFilters } from './archive';
import { confirmDiscardChanges } from './editor-state';

export type View = 'home' | 'archive' | 'editor';

export interface Route {
  view: View;
  coffee: string | null;
  filters: ArchiveFilters;
}

export function readRoute(): Route {
  const params = new URLSearchParams(location.search);
  const viewParam = params.get('view');
  const view: View = viewParam === 'archive' ? 'archive' : viewParam === 'editor' && import.meta.env.DEV ? 'editor' : 'home';
  const match = location.hash.match(/^#coffee\/([a-z0-9-]+)$/);
  return { view, coffee: match?.[1] ?? null, filters: readFilters(params) };
}

export const route = writable<Route>(readRoute());

export function syncRouteFromLocation() {
  route.set(readRoute());
}

export function navigate(view: View, filters: Partial<ArchiveFilters> = {}) {
  if (view === 'editor' && !import.meta.env.DEV) return;
  if (view === get(route).view) return;
  if (!confirmDiscardChanges()) return;
  const nextFilters = view === 'archive' ? { ...emptyFilters, ...filters } : { ...emptyFilters };
  const href =
    view === 'home'
      ? location.pathname
      : view === 'archive'
        ? `${location.pathname}${archiveHref(nextFilters)}`
        : `${location.pathname}?view=editor`;
  history.pushState({}, '', href);
  route.set({ view, coffee: null, filters: nextFilters });
}

/** Applies a filter from outside the archive (a card badge or the coffee details) and opens the archive. */
export function setArchiveFilters(filters: Partial<ArchiveFilters>) {
  const current = get(route);
  if (current.view !== 'archive') {
    navigate('archive', filters);
    return;
  }
  if (current.coffee) closeCoffee();
  replaceFilters({ ...current.filters, ...filters });
}

export function replaceFilters(filters: Partial<ArchiveFilters>) {
  const next = { ...emptyFilters, ...filters };
  const target = `${location.pathname}${archiveHref(next)}`;
  if (location.pathname + location.search !== target) {
    history.replaceState(history.state, '', target);
  }
  route.set({ ...get(route), filters: next });
}

export function closeCoffee() {
  if (!get(route).coffee) return;
  history.replaceState(history.state, '', `${location.pathname}${location.search}`);
  route.update((value) => ({ ...value, coffee: null }));
}
