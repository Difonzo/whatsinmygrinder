<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { coffees, splitOrigins } from '../lib/coffees';
  import { uniqueStrings } from '../lib/archive';
  import { emptyCoffee, normalizeCoffeeData, orderCoffeeData, type Brew, type Coffee, type CoffeeData } from '../lib/types';
  import { mergeImportedCoffee } from '../lib/merge';
  import { isValidSlug, makeSlug } from '../lib/slug';
  import { requestJson } from '../lib/api';
  import { confirmDiscardChanges, unsavedChanges } from '../lib/editor-state';
  import StarRating from './StarRating.svelte';
  import SuggestionInput from './SuggestionInput.svelte';

  let { initialSlug = null }: { initialSlug?: string | null } = $props();
  let selectedSlug = $state('');
  let slug = $state('');
  let slugEdited = $state(false);
  let draft = $state<CoffeeData>(emptyCoffee());
  let isNew = $state(false);
  let unlockSlug = $state(false);
  let jsonText = $state('');
  let jsonError = $state('');
  let jsonFocused = $state(false);
  let importUrl = $state('');
  let busy = $state(false);
  let message = $state('');
  let baseline = $state('');
  let slugTouched = $state(false);
  let dirty = $derived(serializeCoffee(draft) !== baseline || slugTouched);
  const sorted = [...coffees].sort(
    (a, b) => (b.firstTasted ?? '').localeCompare(a.firstTasted ?? '') || (a.name ?? '').localeCompare(b.name ?? '')
  );
  const roasteries = uniqueStrings(coffees.map((coffee) => coffee.roastery));
  const producers = uniqueStrings(coffees.map((coffee) => coffee.producer));
  const origins = uniqueStrings(coffees.flatMap((coffee) => splitOrigins(coffee.origin)));
  const processes = uniqueStrings(coffees.map((coffee) => coffee.process));

  $effect(() => {
    if (isNew && !slugEdited) slug = makeSlug(`${draft.roastery ?? ''} ${draft.name ?? ''}`);
  });
  $effect(() => {
    if (!jsonFocused && !jsonError) jsonText = serializeCoffee(draft);
  });
  $effect(() => {
    unsavedChanges.set(dirty);
  });

  onMount(() => {
    if (initialSlug) loadExisting(initialSlug);
    else if (sorted.length) loadExisting(sorted[0].slug);
    else baseline = serializeCoffee(draft);
  });
  onDestroy(() => unsavedChanges.set(false));

  function handleBeforeUnload(event: BeforeUnloadEvent) {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = '';
  }

  function loadExisting(value: string) {
    const record = coffees.find((coffee) => coffee.slug === value);
    if (!record) return;
    selectedSlug = value;
    slug = value;
    slugEdited = false;
    isNew = false;
    unlockSlug = false;
    draft = toData(record);
    baseline = serializeCoffee(draft);
    slugTouched = false;
    jsonError = '';
    message = '';
  }
  function toData(record: Coffee): CoffeeData {
    const { slug: _slug, ...data } = record;
    return structuredClone(data);
  }
  function serializeCoffee(value: CoffeeData) {
    return JSON.stringify(orderCoffeeData(value), null, 2);
  }
  function syncJsonText() {
    jsonFocused = false;
    if (!jsonError) jsonText = serializeCoffee(draft);
  }
  function newCoffee() {
    isNew = true;
    selectedSlug = '';
    slug = '';
    slugEdited = false;
    unlockSlug = false;
    draft = emptyCoffee();
    baseline = serializeCoffee(draft);
    slugTouched = false;
    jsonError = '';
    message = '';
  }
  function startNewCoffee() {
    if (confirmDiscardChanges()) newCoffee();
  }
  function chooseCoffee(event: Event) {
    const select = event.currentTarget as HTMLSelectElement;
    const value = select.value;
    if (value === selectedSlug) return;
    if (!confirmDiscardChanges()) {
      select.value = selectedSlug;
      return;
    }
    loadExisting(value);
  }
  function setNumber(key: 'rating' | 'price' | 'weightG', value: string) {
    draft = { ...draft, [key]: value === '' ? null : Number(value) };
  }
  function setNullable(key: keyof CoffeeData, value: string) {
    draft = { ...draft, [key]: value || null };
  }
  function updateNotes(value: string) {
    draft = {
      ...draft,
      packageNotes: value
        .split(',')
        .map((note) => note.trim())
        .filter(Boolean)
    };
  }
  function updateJson() {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('JSON must be an object.');
      draft = normalizeCoffeeData(parsed);
      jsonError = '';
    } catch (error) {
      jsonError = error instanceof Error ? error.message : 'Invalid JSON.';
    }
  }
  function addBrew() {
    const brew: Brew = { date: null, method: null, doseG: null, yieldG: null, timeS: null, tempC: null, grind: null, notes: null };
    draft = { ...draft, brews: [...draft.brews, brew] };
  }
  function updateBrew(index: number, key: keyof Brew, value: string) {
    const numberKeys = ['doseG', 'yieldG', 'timeS', 'tempC'];
    const brews = draft.brews.map((brew, i) =>
      i === index
        ? {
            ...brew,
            [key]: numberKeys.includes(key) ? (value === '' ? null : Number(value)) : value || null
          }
        : brew
    );
    draft = { ...draft, brews };
  }
  function removeBrew(index: number) {
    draft = { ...draft, brews: draft.brews.filter((_, i) => i !== index) };
  }
  async function importProduct() {
    message = '';
    busy = true;
    try {
      const result = await requestJson<{ data: CoffeeData }>(
        '/__local/import-product',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: importUrl })
        },
        30_000
      );
      const imported = normalizeCoffeeData(result.data);
      draft = mergeImportedCoffee(draft, imported);
      message = 'Data imported. Review the fields before saving.';
    } catch (error) {
      message = error instanceof Error ? error.message : 'Import failed.';
    } finally {
      busy = false;
    }
  }
  async function save() {
    message = '';
    if (!isValidSlug(slug)) {
      message = 'Slug may contain only lowercase letters, numbers, and hyphens.';
      return;
    }
    if (jsonError) {
      message = 'Fix the JSON before saving.';
      return;
    }
    busy = true;
    try {
      const result = await requestJson<{ ok: boolean; path: string }>('/__local/coffees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, data: draft })
      });
      message = `Saved ${result.path}`;
      baseline = serializeCoffee(draft);
      slugTouched = false;
      isNew = false;
      selectedSlug = slug;
    } catch (error) {
      message = error instanceof Error ? error.message : 'Save failed.';
    } finally {
      busy = false;
    }
  }
</script>

<svelte:window onbeforeunload={handleBeforeUnload} />

<svelte:head><title>Editor — whatsinmygrinder</title></svelte:head>

<main class="page editor" id="main" tabindex="-1">
  <section class="page-title">
    <p class="eyebrow">LOCAL TOOLS</p>
    <h1>Archive editor</h1>
    <p>Changes are written to the project JSON files. They are not included in the public site.</p>
  </section>

  <div class="editor-select">
    <label>
      <span>Select a coffee</span>
      <select value={selectedSlug} onchange={chooseCoffee}>
        {#each sorted as coffee (coffee.slug)}<option value={coffee.slug}>
            {coffee.name ?? coffee.slug} — {coffee.roastery ?? '—'}
            {coffee.rating !== null ? `· ★ ${coffee.rating}` : '· unrated'}
          </option>{/each}
      </select>
    </label>
    <button class="button-secondary" onclick={startNewCoffee}>＋ New coffee</button>
  </div>

  <section class="import-box">
    <div>
      <p class="eyebrow">PRODUCT IMPORT</p>
      <h2>Import product page</h2>
    </div>
    <div class="import-controls">
      <label class="visually-hidden" for="import-url">Product page URL</label>
      <input id="import-url" type="url" bind:value={importUrl} placeholder="https://…/coffee/…" aria-describedby="import-help" />
      <button class="button-secondary" disabled={busy || !importUrl} onclick={importProduct}>{busy ? 'Working…' : 'Autofill'}</button>
    </div>
    <p class="help-text" id="import-help">
      Tries structured data, Shopify pages, and product specifications. Some fields may need a manual correction; rating, personal notes,
      and tasting date stay unchanged.
    </p>
  </section>

  <div class="editor-columns">
    <section class="editor-form">
      <div class="editor-panel-heading">
        <h2>{isNew ? 'New coffee' : 'Coffee details'}</h2>
        <span>{isNew ? 'UNSAVED' : 'LOCAL EDIT'}</span>
      </div>
      <div class="form-grid">
        <label class="field full">
          <span>Slug</span>
          <div class="slug-control">
            <input
              bind:value={slug}
              oninput={() => {
                slugEdited = true;
                slugTouched = true;
              }}
              readonly={!isNew && !unlockSlug}
              placeholder="roaster-coffee-name"
            /><button class="text-link" type="button" onclick={() => (unlockSlug = !unlockSlug)}>{unlockSlug ? 'Lock' : 'Unlock'}</button>
          </div>
        </label>
        <label class="field">
          <span>Name</span><input
            bind:value={draft.name}
            oninput={() => (draft = { ...draft, name: draft.name || null })}
            placeholder="Coffee name"
          />
        </label>
        <div class="field">
          <label for="roaster-input">Roaster</label><SuggestionInput id="roaster-input" bind:value={draft.roastery} options={roasteries} />
        </div>
        <div class="field">
          <label for="producer-input">Producer</label><SuggestionInput
            id="producer-input"
            bind:value={draft.producer}
            options={producers}
            placeholder="Farm or farmer"
          />
        </div>
        <div class="field">
          <label for="origin-input">Origin</label><SuggestionInput
            id="origin-input"
            bind:value={draft.origin}
            options={origins}
            placeholder="Colombia, Ethiopia"
          />
        </div>
        <label class="field">
          <span>Region</span><input bind:value={draft.region} oninput={() => (draft = { ...draft, region: draft.region || null })} />
        </label>
        <label class="field">
          <span>Variety</span><input bind:value={draft.variety} oninput={() => (draft = { ...draft, variety: draft.variety || null })} />
        </label>
        <div class="field">
          <label for="process-input">Process</label><SuggestionInput id="process-input" bind:value={draft.process} options={processes} />
        </div>
        <label class="field">
          <span>Roast</span><select bind:value={draft.roast}>
            <option value={null}>—</option><option value="light">Light</option><option value="medium">Medium</option><option value="dark">
              Dark
            </option>
          </select>
        </label>
        <label class="field">
          <span>Recommended brew</span><select bind:value={draft.brewMethod}>
            <option value={null}>—</option><option value="filter">Filter</option><option value="espresso">Espresso</option><option
              value="omni"
            >
              Omni
            </option>
          </select>
        </label>
        <div class="field">
          <span>Rating</span>
          <div class="rating-control">
            <StarRating rating={draft.rating} interactive label="Rating" onchange={(value) => setNumber('rating', String(value))} /><button
              class="text-link"
              onclick={() => setNumber('rating', '')}
            >
              No rating
            </button>
          </div>
        </div>
        <label class="field">
          <span>Tasting date</span>
          <div class="date-control">
            <input type="date" bind:value={draft.firstTasted} /><button
              class="text-link"
              onclick={() => setNullable('firstTasted', new Date().toISOString().slice(0, 10))}
            >
              Today
            </button>
          </div>
        </label>
        <label class="field">
          <span>Bag size (g)</span><input
            type="number"
            min="0"
            bind:value={draft.weightG}
            oninput={(event) => setNumber('weightG', event.currentTarget.value)}
          />
        </label>
        <label class="field">
          <span>Price (€) <small>(local only)</small></span><input
            type="number"
            min="0"
            step="0.01"
            bind:value={draft.price}
            oninput={(event) => setNumber('price', event.currentTarget.value)}
          />
        </label>
        <label class="field full">
          <span>Shop link</span><input
            type="url"
            bind:value={draft.link}
            oninput={() => (draft = { ...draft, link: draft.link || null })}
          />
        </label>
        <label class="field full">
          <span>Description</span><textarea
            rows="3"
            bind:value={draft.description}
            oninput={() => (draft = { ...draft, description: draft.description || null })}
            placeholder="Short coffee description"></textarea>
        </label>
        <label class="field full">
          <span>Aromatic notes <small>(comma-separated)</small></span><input
            value={draft.packageNotes.join(', ')}
            oninput={(event) => updateNotes(event.currentTarget.value)}
            placeholder="Chocolate, citrus, florals"
          />
        </label>
        <label class="field full">
          <span>My notes</span><textarea
            rows="3"
            bind:value={draft.myNotes}
            oninput={() => (draft = { ...draft, myNotes: draft.myNotes || null })}></textarea>
        </label>
        <label class="field checkbox-field"><input type="checkbox" bind:checked={draft.decaf} /><span>Decaffeinated</span></label>
      </div>

      <div class="brews-editor">
        <div class="brews-heading">
          <h3>Brews</h3>
          <button class="button-secondary small" onclick={addBrew}>＋ Add</button>
        </div>
        {#each draft.brews as brew, index (index)}
          <fieldset class="brew-edit">
            <legend>Brew {index + 1}</legend>
            <button class="remove-brew" aria-label={`Remove brew ${index + 1}`} onclick={() => removeBrew(index)}>×</button>
            <label>
              <span>Date</span><input
                type="date"
                value={brew.date ?? ''}
                oninput={(event) => updateBrew(index, 'date', event.currentTarget.value)}
              />
            </label>
            <label>
              <span>Method</span><input
                value={brew.method ?? ''}
                oninput={(event) => updateBrew(index, 'method', event.currentTarget.value)}
              />
            </label>
            <label>
              <span>Dose (g)</span><input
                type="number"
                value={brew.doseG ?? ''}
                oninput={(event) => updateBrew(index, 'doseG', event.currentTarget.value)}
              />
            </label>
            <label>
              <span>Yield (g)</span><input
                type="number"
                value={brew.yieldG ?? ''}
                oninput={(event) => updateBrew(index, 'yieldG', event.currentTarget.value)}
              />
            </label>
            <label>
              <span>Time (s)</span><input
                type="number"
                value={brew.timeS ?? ''}
                oninput={(event) => updateBrew(index, 'timeS', event.currentTarget.value)}
              />
            </label>
            <label>
              <span>Temperature</span><input
                type="number"
                value={brew.tempC ?? ''}
                oninput={(event) => updateBrew(index, 'tempC', event.currentTarget.value)}
              />
            </label>
            <label>
              <span>Grind</span><input
                value={brew.grind ?? ''}
                oninput={(event) => updateBrew(index, 'grind', event.currentTarget.value)}
              />
            </label>
            <label class="wide">
              <span>Notes</span><input
                value={brew.notes ?? ''}
                oninput={(event) => updateBrew(index, 'notes', event.currentTarget.value)}
              />
            </label>
          </fieldset>
        {/each}
      </div>
      <div class="save-row">
        <button class="button-primary" disabled={busy} onclick={save}>Save to <code>data/coffees/{slug || '…'}.json</code></button>
        <p
          class:success={message.startsWith('Saved') || message.startsWith('Data imported')}
          class="editor-message"
          role="status"
          aria-live="polite"
        >
          {message}
        </p>
      </div>
    </section>
    <section class="json-panel">
      <div class="editor-panel-heading">
        <h2>JSON</h2>
        <span>CANONICAL ORDER</span>
      </div>
      <textarea
        class:error={jsonError}
        class="json-textarea"
        spellcheck="false"
        bind:value={jsonText}
        oninput={updateJson}
        onfocus={() => (jsonFocused = true)}
        onblur={syncJsonText}
        aria-label="Coffee JSON"
        aria-invalid={Boolean(jsonError)}
        aria-describedby={jsonError ? 'json-error' : 'json-help'}></textarea>
      {#if jsonError}<p class="json-error" id="json-error" role="alert">{jsonError}</p>{:else}<p class="help-text" id="json-help">
          The panel is synced with the form. Keys are saved in the expected order.
        </p>{/if}
    </section>
  </div>
</main>
