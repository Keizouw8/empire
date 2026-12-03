<script module lang="ts">
	import { modal } from "./dialogModal.svelte";
	
	export interface Option {
		text: string;
		value: string;
	}

	let title: string = $state("Choose:");
	let options: Option[] = $state([]);

	export async function multiPrompt({ title: prompt, options: optionsList }: { title?: string, options?: Option[] }){
		title = prompt || "Choose:";
		options = optionsList || [];
		return await modal(multiOptionSelect) as string;
	}
</script>
{#snippet multiOptionSelect()}
	<h2>{title}</h2>
	<div class="options">
		{#each options as option}
			<button class="option" value={option.value}>{option.text}</button>
		{:else}
			<p>no options</p>
		{/each}
	</div>
{/snippet}
<style>
	.options {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		max-width: 90vw;
		max-height: 90vh;
		overflow: scroll;
	}
	
	.option {
		text-align: left;
	}
</style>