<script module lang="ts">
    import type { Snippet } from "svelte";
    
	let active: {
		content: Snippet | null;
		style?: string
	} = $state({ content: null });

	export function showModal(content: Snippet, style?: string){
		active.content = content;
		active.style = style;
	}

	export function hideModal(content: Snippet){
		if(active.content != content) return;
		active.content = null;
		active.style = undefined;
	}
</script>
<script lang="ts">
	let mousePos = $state({ x: 0, y: 0 });
	
	function onpointermove(e: PointerEvent){
		mousePos.x = e.clientX;
		mousePos.y = e.clientY;
	}
</script>
<svelte:window {onpointermove} />
{#if active.content}
	<div
		class="floating-modal"
		style:transform="translate(clamp(0px, {mousePos.x}px, calc(100vw - 100%)), clamp(0px, {mousePos.y}px, calc(100vh - 100%)))"
		style={active.style}
	>
		{@render active.content?.() }
	</div>
{/if}
<style>
	.floating-modal {
		position: fixed;
		display: flex;
		z-index: 99;
		left: 0;
		top: 0;
		background: white;
		border: solid 2px black;
		padding: 10px;
		pointer-events: none;
		user-select: none;
	}
</style>