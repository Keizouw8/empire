<script lang="ts" module>
	export interface Option {
		text: string;
		value: string;
	}
</script>
<script lang="ts">
	let { title: defaultTitle, options: defaultOptions }: { title?: string, options?: Option[] } = $props();

	let elem: HTMLDialogElement | null = $state(null);
	let title: string = $state("Choose:");
	let options: Option[] = $state([]);

	export async function prompt({ title: prompt, options: optionsList }: { title?: string, options?: Option[] }){
		if (!elem) return alert("dialog element null");

		title = prompt || defaultTitle || "Choose:";
		options = optionsList || defaultOptions || [];

		elem.showModal();

		return await new Promise<string | undefined>(function(resolve){
			function closeEvent(){
				resolve(elem?.returnValue);
				elem?.removeEventListener("close", closeEvent);
			}
			elem?.addEventListener("close", closeEvent);
		});
	}
</script>
<dialog bind:this={elem}>
	<form method="dialog">
		<h2>{title}</h2>
		<div class="options">
			{#each options as option}
				<button class="option" value={option.value}>{option.text}</button>
			{:else}
				<p>no options</p>
			{/each}
		</div>
	</form>
</dialog>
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