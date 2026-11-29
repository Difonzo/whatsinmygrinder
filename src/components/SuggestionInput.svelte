<script lang="ts">
  interface Props {
    id: string;
    value?: string | null;
    options?: string[];
    placeholder?: string;
  }

  let { id, value = $bindable(null), options = [], placeholder = '' }: Props = $props();

  let open = $state(false);
  let activeIndex = $state(-1);
  let query = $state('');

  let filtered = $derived(options.filter((option) => option.toLocaleLowerCase('en').includes(query.toLocaleLowerCase('en'))));

  function handleInput(event: Event) {
    value = (event.currentTarget as HTMLInputElement).value || null;
    query = value ?? '';
    open = true;
    activeIndex = 0;
  }
  function handleFocus() {
    query = '';
    open = true;
    activeIndex = 0;
  }
  function handleBlur() {
    open = false;
  }
  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      if (!filtered.length) return;
      event.preventDefault();
      open = true;
      activeIndex = activeIndex < 0 ? 0 : Math.min(filtered.length - 1, activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      if (!filtered.length) return;
      event.preventDefault();
      activeIndex = Math.max(0, activeIndex - 1);
    } else if (event.key === 'Enter' && open) {
      const option = filtered[activeIndex];
      if (!option) return;
      event.preventDefault();
      choose(option);
    } else if (event.key === 'Escape') {
      open = false;
    }
  }
  function choose(option: string | undefined) {
    if (!option) return;
    value = option;
    open = false;
  }
</script>

<div class="suggestion">
  <input
    {id}
    {placeholder}
    value={value ?? ''}
    autocomplete="off"
    role="combobox"
    aria-autocomplete="list"
    aria-expanded={open && filtered.length > 0}
    aria-controls={`${id}-listbox`}
    aria-activedescendant={open && filtered.length > 0 && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined}
    oninput={handleInput}
    onfocus={handleFocus}
    onblur={handleBlur}
    onkeydown={handleKeydown}
  />
  {#if open && filtered.length}
    <div class="suggestion-list" role="listbox" id={`${id}-listbox`}>
      {#each filtered as option, index (option)}
        <button
          type="button"
          role="option"
          id={`${id}-option-${index}`}
          tabindex="-1"
          aria-selected={index === activeIndex}
          class:active={index === activeIndex}
          onmousedown={(event) => {
            event.preventDefault();
            choose(option);
          }}
          onclick={() => choose(option)}
        >
          {option}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .suggestion {
    position: relative;
  }
  .suggestion-list {
    position: absolute;
    z-index: 60;
    top: calc(100% + 2px);
    left: 0;
    right: 0;
    max-height: 220px;
    overflow: auto;
    background: var(--surface-raised);
    border: 1px solid var(--line-strong);
    box-shadow: 0 8px 20px rgb(0 0 0 / 0.35);
  }
  .suggestion-list button {
    display: block;
    width: 100%;
    padding: 0.42rem 0.55rem;
    border: 0;
    color: var(--text);
    background: transparent;
    text-align: left;
    font-size: 0.78rem;
    cursor: pointer;
  }
  .suggestion-list button.active,
  .suggestion-list button:hover {
    color: var(--accent-hot);
    background: var(--surface-sunken);
  }
</style>
