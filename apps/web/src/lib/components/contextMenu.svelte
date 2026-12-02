<script module lang="ts">
	export interface Option {
		text: string;
		handler: Function;
		value?: any;
	}

	let open = $state(false);
	let options: Option[][] = $state([]);
	let pos = $state({ x: 0, y: 0 });

	export function spawnMenu(event: MouseEvent, optionsList: Option[][]){
		event?.preventDefault();
		options = optionsList;
		pos = { x: event.clientX, y: event.clientY };
		open = true;
	}
</script>
<script lang="ts">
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
<svelte:window {onkeydown} />
{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="backdrop" onclick={exit} oncontextmenu={exit}></div>
	<ul class="contextMenu" style:transform="translate(clamp(0px, {pos.x}px, calc(100vw - 100%)), clamp(0px, {pos.y}px, calc(100vh - 100%)))">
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
		border: solid 2px black;
		z-index: 1000;
		top: 0;
		left: 0;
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