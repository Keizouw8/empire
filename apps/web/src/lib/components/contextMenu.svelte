<script module lang="ts">
	export interface Option {
		text: string;
		handler: Function;
		value?: any;
	}
</script>
<script lang="ts">
	let open = $state(false);
	let options: Option[][] = $state([]);
	let mousePos = $state({ x: 0, y: 0 });
	let dimensions = $state({ width: 0, height: 0 });
	let windowDimensions = $state({ width: 0, height: 0 });
	let pos = $derived({ x: Math.min(mousePos.x, windowDimensions.width - dimensions.width), y: Math.min(mousePos.y, windowDimensions.height - dimensions.height) });
	
	export function spawnMenu(event: MouseEvent, optionsList: Option[][]){
		event?.preventDefault();
		options = optionsList;
		mousePos = { x: event.clientX, y: event.clientY };
		open = true;
	}

	function onkeydown(e: KeyboardEvent){
		if(open && e.key == "Escape") close();
	}

	function exit(e: MouseEvent){
		e.preventDefault();
		e.stopPropagation();
		close();
	}

	function close() {
		open = false;
		options = [];
	}
</script>
<svelte:window bind:innerWidth={windowDimensions.width} bind:innerHeight={windowDimensions.height} {onkeydown} />
{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="backdrop" onclick={exit} oncontextmenu={exit}></div>
	<ul class="contextMenu" style="top: {pos.y}px; left: {pos.x}px" bind:offsetWidth={dimensions.width} bind:offsetHeight={dimensions.height}>
		{#each options as optionsSection, i}
			{#if i > 0} <hr> {/if}
			{#each optionsSection as option}
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
				<li class="option" onclick={() => {
					close();
					option.handler(option.value);
				}}>{option.text}</li>
			{/each}
		{/each}
	</ul>
{/if}
<style>
	.contextMenu {
		position: fixed;
		max-width: 200px;
		margin: 0;
		padding: 0px;
		padding-top: 10px;
		padding-bottom: 10px;
		list-style: none;
		background: white;
		border: solid 1px black;
		z-index: 1000;
	}

	.backdrop{
		position: fixed;
		inset: 0;
		z-index: 999;
		background: transparent;
	}

	.option {
		cursor: default;
		padding: 5px;
	}

	hr {
		margin: 5px;
	}

	.option:hover {
		background: lightgray;
	}
</style>