<script lang="ts">
  import { onMount } from 'svelte';
  import { coffees } from '../lib/coffees';
  import { emptyCoffee, type Brew, type CoffeeData } from '../lib/types';
  import StarRating from './StarRating.svelte';

  export let initialSlug: string | null = null;
  let selectedSlug = initialSlug ?? '';
  let slug = selectedSlug;
  let slugEdited = false;
  let draft: CoffeeData = emptyCoffee();
  let isNew = false;
  let unlockSlug = false;
  let jsonText = '';
  let jsonError = '';
  let importUrl = '';
  let busy = false;
  let message = '';
  let tagInput = '';
  let sorted = [...coffees].sort((a, b) => (b.firstTasted ?? '').localeCompare(a.firstTasted ?? '') || (a.name ?? '').localeCompare(b.name ?? ''));
  $: roasteries = [...new Set(coffees.map((coffee) => coffee.roastery).filter((value): value is string => Boolean(value)))];
  $: origins = [...new Set(coffees.flatMap((coffee) => coffee.origin?.split(',').map((item) => item.trim()) ?? []))];
  $: processes = [...new Set(coffees.map((coffee) => coffee.process).filter((value): value is string => Boolean(value)))];
  $: if (isNew && !slugEdited) slug = makeSlug(`${draft.roastery ?? ''} ${draft.name ?? ''}`);
  $: jsonText = JSON.stringify(draft, null, 2);

  onMount(() => {
    if (initialSlug) loadExisting(initialSlug);
    else if (sorted.length) loadExisting(sorted[0].slug);
  });

  function loadExisting(value: string) {
    const record = coffees.find((coffee) => coffee.slug === value);
    if (!record) return;
    selectedSlug = value;
    slug = value;
    slugEdited = false;
    isNew = false;
    unlockSlug = false;
    draft = toData(record);
    jsonError = '';
    message = '';
  }
  function toData(record: any): CoffeeData {
    const { slug: _slug, ...data } = record;
    return structuredClone(data);
  }
  function newCoffee() {
    isNew = true;
    selectedSlug = '';
    slug = '';
    slugEdited = false;
    unlockSlug = false;
    draft = emptyCoffee();
    jsonError = '';
    message = '';
  }
  function makeSlug(value: string) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function setNumber(key: 'rating' | 'price' | 'weightG', value: string) {
    draft = { ...draft, [key]: value === '' ? null : Number(value) };
  }
  function setNullable(key: keyof CoffeeData, value: string) {
    draft = { ...draft, [key]: value || null };
  }
  function updateNotes(value: string) {
    draft = { ...draft, packageNotes: value.split(',').map((note) => note.trim()).filter(Boolean) };
  }
  function updateJson() {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('JSON must be an object.');
      draft = { ...emptyCoffee(), ...parsed };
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
    const brews = draft.brews.map((brew, i) => i === index ? {
      ...brew,
      [key]: numberKeys.includes(key) ? (value === '' ? null : Number(value)) : (value || null)
    } : brew);
    draft = { ...draft, brews };
  }
  function removeBrew(index: number) {
    draft = { ...draft, brews: draft.brews.filter((_, i) => i !== index) };
  }
  async function importProduct() {
    message = '';
    busy = true;
    try {
      const response = await fetch('/__local/import-product', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: importUrl })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Import failed.');
      const imported = result.data as CoffeeData;
      draft = {
        ...draft,
        ...imported,
        description: imported.description || draft.description,
        rating: draft.rating,
        myNotes: draft.myNotes,
        firstTasted: draft.firstTasted
      };
      message = 'Data imported. Review the fields before saving.';
    } catch (error) {
      message = error instanceof Error ? error.message : 'Import failed.';
    } finally { busy = false; }
  }
  async function save() {
    message = '';
    if (!/^[a-z0-9-]+$/.test(slug)) { message = 'Slug may contain only lowercase letters, numbers, and hyphens.'; return; }
    if (jsonError) { message = 'Fix the JSON before saving.'; return; }
    busy = true;
    try {
      const response = await fetch('/__local/coffees', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, data: draft })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Save failed.');
      message = `Saved ${result.path}`;
      isNew = false;
      selectedSlug = slug;
    } catch (error) {
      message = error instanceof Error ? error.message : 'Save failed.';
    } finally { busy = false; }
  }
</script>

<main class="page editor">
  <section class="page-title">
    <p class="eyebrow">LOCAL TOOLS</p>
    <h1>Archive editor</h1>
    <p>Changes are written to the project JSON files. They are not included in the public site.</p>
  </section>

  <div class="editor-select">
    <label><span>Select a coffee</span>
      <select value={selectedSlug} on:change={(event) => loadExisting(event.currentTarget.value)}>
        {#each sorted as coffee}<option value={coffee.slug}>{coffee.name ?? coffee.slug} — {coffee.roastery ?? '—'} {coffee.rating !== null ? `· ★ ${coffee.rating}` : '· unrated'}</option>{/each}
      </select>
    </label>
    <button class="button-secondary" on:click={newCoffee}>＋ New coffee</button>
  </div>

  <section class="import-box">
    <div><p class="eyebrow">PRODUCT IMPORT</p><h2>Import product page</h2></div>
    <div class="import-controls"><input type="url" bind:value={importUrl} placeholder="https://…/coffee/…" /><button class="button-secondary" disabled={busy || !importUrl} on:click={importProduct}>{busy ? 'Working…' : 'Autofill'}</button></div>
    <p class="help-text">Tries structured data, Shopify pages, and product specifications. Some fields may need a manual correction; rating, personal notes, and tasting date stay unchanged.</p>
  </section>

  <div class="editor-columns">
    <section class="editor-form">
      <div class="editor-panel-heading"><h2>{isNew ? 'New coffee' : 'Coffee details'}</h2><span>{isNew ? 'UNSAVED' : 'LOCAL EDIT'}</span></div>
      <div class="form-grid">
      <label class="field full"><span>Slug</span><div class="slug-control"><input bind:value={slug} on:input={() => slugEdited = true} readonly={!isNew && !unlockSlug} placeholder="roaster-coffee-name" /><button class="text-link" type="button" on:click={() => unlockSlug = !unlockSlug}>{unlockSlug ? 'Lock' : 'Unlock'}</button></div></label>
        <label class="field"><span>Name</span><input bind:value={draft.name} on:input={() => draft = { ...draft, name: draft.name || null }} placeholder="Coffee name" /></label>
        <label class="field"><span>Roaster</span><input list="roasteries" bind:value={draft.roastery} on:input={() => draft = { ...draft, roastery: draft.roastery || null }} /><datalist id="roasteries">{#each roasteries as item}<option value={item}></option>{/each}</datalist></label>
        <label class="field"><span>Origin</span><input list="origins" bind:value={draft.origin} on:input={() => draft = { ...draft, origin: draft.origin || null }} placeholder="Colombia, Ethiopia" /><datalist id="origins">{#each origins as item}<option value={item}></option>{/each}</datalist></label>
        <label class="field"><span>Region</span><input bind:value={draft.region} on:input={() => draft = { ...draft, region: draft.region || null }} /></label>
        <label class="field"><span>Variety</span><input bind:value={draft.variety} on:input={() => draft = { ...draft, variety: draft.variety || null }} /></label>
        <label class="field"><span>Process</span><input list="processes" bind:value={draft.process} on:input={() => draft = { ...draft, process: draft.process || null }} /><datalist id="processes">{#each processes as item}<option value={item}></option>{/each}</datalist></label>
        <label class="field"><span>Roast</span><select bind:value={draft.roast}><option value={null}>—</option><option value="light">Light</option><option value="medium">Medium</option><option value="dark">Dark</option></select></label>
        <label class="field"><span>Recommended brew</span><select bind:value={draft.brewMethod}><option value={null}>—</option><option value="filter">Filter</option><option value="espresso">Espresso</option><option value="omni">Omni</option></select></label>
        <div class="field"><span>Rating</span><div class="rating-control"><StarRating rating={draft.rating} interactive on:change={(event) => setNumber('rating', String(event.detail))} /><button class="text-link" on:click={() => setNumber('rating', '')}>No rating</button></div></div>
        <label class="field"><span>Tasting date</span><div class="date-control"><input type="date" bind:value={draft.firstTasted} /><button class="text-link" on:click={() => setNullable('firstTasted', new Date().toISOString().slice(0, 10))}>Today</button></div></label>
        <label class="field"><span>Bag size (g)</span><input type="number" min="0" bind:value={draft.weightG} on:input={(event) => setNumber('weightG', event.currentTarget.value)} /></label>
        <label class="field"><span>Price (€) <small>(local only)</small></span><input type="number" min="0" step="0.01" bind:value={draft.price} on:input={(event) => setNumber('price', event.currentTarget.value)} /></label>
        <label class="field full"><span>Shop link</span><input type="url" bind:value={draft.link} on:input={() => draft = { ...draft, link: draft.link || null }} /></label>
        <label class="field full"><span>Description</span><textarea rows="3" bind:value={draft.description} on:input={() => draft = { ...draft, description: draft.description || null }} placeholder="Short coffee description"></textarea></label>
        <label class="field full"><span>Aromatic notes <small>(comma-separated)</small></span><input value={draft.packageNotes.join(', ')} on:input={(event) => updateNotes(event.currentTarget.value)} placeholder="Chocolate, citrus, florals" /></label>
        <label class="field full"><span>My notes</span><textarea rows="3" bind:value={draft.myNotes} on:input={() => draft = { ...draft, myNotes: draft.myNotes || null }}></textarea></label>
        <label class="field checkbox-field"><input type="checkbox" bind:checked={draft.decaf} /><span>Decaffeinated</span></label>
      </div>

      <div class="brews-editor">
        <div class="brews-heading"><h3>Brews</h3><button class="button-secondary small" on:click={addBrew}>＋ Add</button></div>
        {#each draft.brews as brew, index}
          <fieldset class="brew-edit">
            <legend>Brew {index + 1}</legend>
            <button class="remove-brew" aria-label="Remove brew" on:click={() => removeBrew(index)}>×</button>
            <label><span>Date</span><input type="date" value={brew.date ?? ''} on:input={(event) => updateBrew(index, 'date', event.currentTarget.value)} /></label>
            <label><span>Method</span><input value={brew.method ?? ''} on:input={(event) => updateBrew(index, 'method', event.currentTarget.value)} /></label>
            <label><span>Dose (g)</span><input type="number" value={brew.doseG ?? ''} on:input={(event) => updateBrew(index, 'doseG', event.currentTarget.value)} /></label>
            <label><span>Yield (g)</span><input type="number" value={brew.yieldG ?? ''} on:input={(event) => updateBrew(index, 'yieldG', event.currentTarget.value)} /></label>
            <label><span>Time (s)</span><input type="number" value={brew.timeS ?? ''} on:input={(event) => updateBrew(index, 'timeS', event.currentTarget.value)} /></label>
            <label><span>Temperature</span><input type="number" value={brew.tempC ?? ''} on:input={(event) => updateBrew(index, 'tempC', event.currentTarget.value)} /></label>
            <label><span>Grind</span><input value={brew.grind ?? ''} on:input={(event) => updateBrew(index, 'grind', event.currentTarget.value)} /></label>
            <label class="wide"><span>Notes</span><input value={brew.notes ?? ''} on:input={(event) => updateBrew(index, 'notes', event.currentTarget.value)} /></label>
          </fieldset>
        {/each}
      </div>
      <div class="save-row"><button class="button-primary" disabled={busy} on:click={save}>Save to <code>data/coffees/{slug || '…'}.json</code></button>{#if message}<p class:success={message.startsWith('Saved') || message.startsWith('Data imported')} class="editor-message">{message}</p>{/if}</div>
    </section>
    <section class="json-panel">
      <div class="editor-panel-heading"><h2>JSON</h2><span>CANONICAL ORDER</span></div>
      <textarea class:error={jsonError} class="json-textarea" spellcheck="false" bind:value={jsonText} on:input={updateJson} aria-label="Coffee JSON"></textarea>
      {#if jsonError}<p class="json-error">{jsonError}</p>{:else}<p class="help-text">The panel is synced with the form. Keys are saved in the expected order.</p>{/if}
    </section>
  </div>
</main>
