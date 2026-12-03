<script lang="ts">
	import favicon from "#lib/assets/favicon.svg";
	import type { LayoutProps } from "./$types";

	import ToolTip from "#lib/components/toolTip.svelte";
	import ContextMenu from "#lib/components/contextMenu.svelte";
	import DialogModal from "#lib/components/dialogModal.svelte";
	
	let { children }: LayoutProps = $props();
</script>
<svelte:head>
	<link rel="icon" href={favicon} />
	<title>empire</title>
</svelte:head>
{@render children()}
<DialogModal />
<ToolTip />
<ContextMenu />
<style>
	:global(html:has(body[inert])){
		cursor: wait;
	}
</style>