<script lang="ts">
  import type { Snippet } from 'svelte';
  import { provideUITheme } from '@ui-theme/svelte';
  import { cookieStorage, readUITheme } from '@ui-theme/svelte/sveltekit';
  import '../../../shared/styles.css';

  let {
    data,
    children,
  }: { data: { uiTheme: ReturnType<typeof readUITheme> }; children: Snippet } =
    $props();

  provideUITheme(() => ({ ...data.uiTheme, storage: cookieStorage }));
</script>

{@render children()}
