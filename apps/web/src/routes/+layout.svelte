<script lang="ts">
	import favicon from "#lib/assets/favicon.svg";
	import type { LayoutProps } from "./$types";

	import FloatingModal from "#lib/components/floatingModal.svelte";
	
	let { children }: LayoutProps = $props();
</script>
<svelte:head>
	<link rel="icon" href={favicon} />
	<title>empire</title>
</svelte:head>
{@render children()}
<FloatingModal />
<style>
	:global(html:has(body[inert])){
		cursor: wait;
	}
</style>