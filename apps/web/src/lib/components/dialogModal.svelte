<script module lang="ts">
    import type { Snippet } from "svelte";

	let dialog: HTMLDialogElement | null = $state(null);
	let form: HTMLFormElement | null = $state(null);
	let snippet: Snippet<[any]> | null = $state(null);
	let arg: any = $state(undefined);

	export async function modal<T extends any>(content: Snippet<[T]>, argument?: T){
		if (!dialog) throw Error("dialog element null");
		
		snippet = content;
		arg = argument;
		dialog.showModal();
		
		return await new Promise(function(resolve){
			function closeEvent(){
				snippet = null;
				arg = undefined;
				dialog?.removeEventListener("close", closeEvent);
				let returnValue = dialog?.returnValue;
				resolve(returnValue == "submit" ? Object.fromEntries(new FormData(form!).entries()) : returnValue);
			}
			dialog?.addEventListener("close", closeEvent);
		});
	}
</script>
<dialog bind:this={dialog}>
	<form method="dialog" bind:this={form} >
		{@render snippet?.(arg)}
	</form>
</dialog>