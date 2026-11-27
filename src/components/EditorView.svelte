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
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Il JSON deve essere un oggetto.');
      draft = { ...emptyCoffee(), ...parsed };
      jsonError = '';
    } catch (error) {
      jsonError = error instanceof Error ? error.message : 'JSON non valido.';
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
  async function importKofio() {
    message = '';
    busy = true;
    try {
      const response = await fetch('/__local/import-kofio', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: importUrl })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Importazione non riuscita.');
      const imported = result.data as CoffeeData;
      draft = {
        ...draft,
        ...imported,
        rating: draft.rating,
        myNotes: draft.myNotes,
        firstTasted: draft.firstTasted
      };
      message = 'Dati importati. Controlla i campi prima di salvare.';
    } catch (error) {
      message = error instanceof Error ? error.message : 'Errore durante l’importazione.';
    } finally { busy = false; }
  }
  async function save() {
    message = '';
    if (!/^[a-z0-9-]+$/.test(slug)) { message = 'Lo slug può contenere solo lettere minuscole, numeri e trattini.'; return; }
    if (jsonError) { message = 'Correggi il JSON prima di salvare.'; return; }
    busy = true;
    try {
      const response = await fetch('/__local/coffees', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, data: draft })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Salvataggio non riuscito.');
      message = `Salvato ${result.path}`;
      isNew = false;
      selectedSlug = slug;
    } catch (error) {
      message = error instanceof Error ? error.message : 'Errore durante il salvataggio.';
    } finally { busy = false; }
  }
</script>

<main class="page editor">
  <section class="page-title">
    <p class="eyebrow">STRUMENTI LOCALI</p>
    <h1>Editor archivio</h1>
    <p>Le modifiche vengono scritte nei file JSON del progetto. Non saranno incluse nel sito pubblico.</p>
  </section>

  <div class="editor-select">
    <label><span>Seleziona un caffè</span>
      <select value={selectedSlug} on:change={(event) => loadExisting(event.currentTarget.value)}>
        {#each sorted as coffee}<option value={coffee.slug}>{coffee.name ?? coffee.slug} — {coffee.roastery ?? '—'} {coffee.rating !== null ? `· ★ ${coffee.rating}` : '· da valutare'}</option>{/each}
      </select>
    </label>
    <button class="button-secondary" on:click={newCoffee}>＋ Nuovo caffè</button>
  </div>

  <section class="import-box">
    <div><p class="eyebrow">IMPORTAZIONE PRODOTTO</p><h2>Importa da URL Kofio</h2></div>
    <div class="import-controls"><input type="url" bind:value={importUrl} placeholder="https://www.kofio.co/coffee/…" /><button class="button-secondary" disabled={busy || !importUrl} on:click={importKofio}>{busy ? 'Attendi…' : 'Auto-compila'}</button></div>
    <p class="help-text">Compila i dati disponibili dalla scheda. Voto, note personali e data assaggio restano invariati.</p>
  </section>

  <div class="editor-columns">
    <section class="editor-form">
      <div class="editor-panel-heading"><h2>{isNew ? 'Nuovo caffè' : 'Dettagli caffè'}</h2><span>{isNew ? 'NON SALVATO' : 'MODIFICA LOCALE'}</span></div>
      <div class="form-grid">
      <label class="field full"><span>Slug</span><div class="slug-control"><input bind:value={slug} on:input={() => slugEdited = true} readonly={!isNew && !unlockSlug} placeholder="torrefattore-nome-caffe" /><button class="text-link" type="button" on:click={() => unlockSlug = !unlockSlug}>{unlockSlug ? 'Blocca' : 'Sblocca'}</button></div></label>
        <label class="field"><span>Nome</span><input bind:value={draft.name} on:input={() => draft = { ...draft, name: draft.name || null }} placeholder="Nome del caffè" /></label>
        <label class="field"><span>Torrefattore</span><input list="roasteries" bind:value={draft.roastery} on:input={() => draft = { ...draft, roastery: draft.roastery || null }} /><datalist id="roasteries">{#each roasteries as item}<option value={item}></option>{/each}</datalist></label>
        <label class="field"><span>Origine</span><input list="origins" bind:value={draft.origin} on:input={() => draft = { ...draft, origin: draft.origin || null }} placeholder="Colombia, Ethiopia" /><datalist id="origins">{#each origins as item}<option value={item}></option>{/each}</datalist></label>
        <label class="field"><span>Regione</span><input bind:value={draft.region} on:input={() => draft = { ...draft, region: draft.region || null }} /></label>
        <label class="field"><span>Varietà</span><input bind:value={draft.variety} on:input={() => draft = { ...draft, variety: draft.variety || null }} /></label>
        <label class="field"><span>Processo</span><input list="processes" bind:value={draft.process} on:input={() => draft = { ...draft, process: draft.process || null }} /><datalist id="processes">{#each processes as item}<option value={item}></option>{/each}</datalist></label>
        <label class="field"><span>Tostatura</span><select bind:value={draft.roast}><option value={null}>—</option><option value="light">Light</option><option value="medium">Medium</option><option value="dark">Dark</option></select></label>
        <label class="field"><span>Metodo consigliato</span><select bind:value={draft.brewMethod}><option value={null}>—</option><option value="filter">Filter</option><option value="espresso">Espresso</option><option value="omni">Omni</option></select></label>
        <div class="field"><span>Voto</span><div class="rating-control"><StarRating rating={draft.rating} interactive on:change={(event) => setNumber('rating', String(event.detail))} /><button class="text-link" on:click={() => setNumber('rating', '')}>Senza voto</button></div></div>
        <label class="field"><span>Data assaggio</span><div class="date-control"><input type="date" bind:value={draft.firstTasted} /><button class="text-link" on:click={() => setNullable('firstTasted', new Date().toISOString().slice(0, 10))}>Oggi</button></div></label>
        <label class="field"><span>Confezione (g)</span><input type="number" min="0" bind:value={draft.weightG} on:input={(event) => setNumber('weightG', event.currentTarget.value)} /></label>
        <label class="field"><span>Prezzo (€) <small>(solo locale)</small></span><input type="number" min="0" step="0.01" bind:value={draft.price} on:input={(event) => setNumber('price', event.currentTarget.value)} /></label>
        <label class="field full"><span>Link negozio</span><input type="url" bind:value={draft.link} on:input={() => draft = { ...draft, link: draft.link || null }} /></label>
        <label class="field full"><span>Note aromatiche <small>(separate da virgola)</small></span><input value={draft.packageNotes.join(', ')} on:input={(event) => updateNotes(event.currentTarget.value)} placeholder="Cioccolato, agrumi, fiori" /></label>
        <label class="field full"><span>Le mie note</span><textarea rows="3" bind:value={draft.myNotes} on:input={() => draft = { ...draft, myNotes: draft.myNotes || null }}></textarea></label>
        <label class="field checkbox-field"><input type="checkbox" bind:checked={draft.decaf} /><span>Decaffeinato</span></label>
      </div>

      <div class="brews-editor">
        <div class="brews-heading"><h3>Estrazioni</h3><button class="button-secondary small" on:click={addBrew}>＋ Aggiungi</button></div>
        {#each draft.brews as brew, index}
          <fieldset class="brew-edit">
            <legend>Estrazione {index + 1}</legend>
            <button class="remove-brew" aria-label="Rimuovi estrazione" on:click={() => removeBrew(index)}>×</button>
            <label><span>Data</span><input type="date" value={brew.date ?? ''} on:input={(event) => updateBrew(index, 'date', event.currentTarget.value)} /></label>
            <label><span>Metodo</span><input value={brew.method ?? ''} on:input={(event) => updateBrew(index, 'method', event.currentTarget.value)} /></label>
            <label><span>Dose (g)</span><input type="number" value={brew.doseG ?? ''} on:input={(event) => updateBrew(index, 'doseG', event.currentTarget.value)} /></label>
            <label><span>Resa (g)</span><input type="number" value={brew.yieldG ?? ''} on:input={(event) => updateBrew(index, 'yieldG', event.currentTarget.value)} /></label>
            <label><span>Tempo (s)</span><input type="number" value={brew.timeS ?? ''} on:input={(event) => updateBrew(index, 'timeS', event.currentTarget.value)} /></label>
            <label><span>Temperatura</span><input type="number" value={brew.tempC ?? ''} on:input={(event) => updateBrew(index, 'tempC', event.currentTarget.value)} /></label>
            <label><span>Macinatura</span><input value={brew.grind ?? ''} on:input={(event) => updateBrew(index, 'grind', event.currentTarget.value)} /></label>
            <label class="wide"><span>Note</span><input value={brew.notes ?? ''} on:input={(event) => updateBrew(index, 'notes', event.currentTarget.value)} /></label>
          </fieldset>
        {/each}
      </div>
      <div class="save-row"><button class="button-primary" disabled={busy} on:click={save}>Salva in <code>data/coffees/{slug || '…'}.json</code></button>{#if message}<p class:success={message.startsWith('Salvato') || message.startsWith('Dati importati')} class="editor-message">{message}</p>{/if}</div>
    </section>
    <section class="json-panel">
      <div class="editor-panel-heading"><h2>JSON</h2><span>ORDINE CANONICO</span></div>
      <textarea class:error={jsonError} class="json-textarea" spellcheck="false" bind:value={jsonText} on:input={updateJson} aria-label="JSON del caffè"></textarea>
      {#if jsonError}<p class="json-error">{jsonError}</p>{:else}<p class="help-text">Il pannello è sincronizzato con il modulo. Le chiavi verranno salvate nell’ordine previsto.</p>{/if}
    </section>
  </div>
</main>
