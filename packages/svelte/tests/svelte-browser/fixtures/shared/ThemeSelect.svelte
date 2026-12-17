<script lang="ts">
  let {
    label,
    value,
    options,
    disabled = false,
    onselect,
  }: {
    label: string;
    value: string;
    options: readonly string[];
    disabled?: boolean;
    onselect: (value: string, element: HTMLElement) => void;
  } = $props();

  let open = $state(false);
  let trigger = $state<HTMLButtonElement>();
  const id = $props.id();

  const title = (text: string) => text[0]!.toUpperCase() + text.slice(1);

  function choose(option: string) {
    open = false;

    if (trigger) onselect(option, trigger);
  }
</script>

<svelte:document
  onkeydown={(event) => {
    if (event.key === 'Escape') open = false;
  }}
/>

<div class="select">
  <button
    bind:this={trigger}
    type="button"
    role="combobox"
    aria-haspopup="listbox"
    aria-label={label}
    aria-expanded={open}
    aria-controls={id}
    {disabled}
    onclick={() => (open = !open)}
  >
    {title(value)}
  </button>
  {#if open}
    <ul {id} role="listbox">
      {#each options as option (option)}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <li
          role="option"
          tabindex="-1"
          aria-selected={option === value}
          onclick={() => choose(option)}
        >
          {title(option)}
        </li>
      {/each}
    </ul>
  {/if}
</div>
