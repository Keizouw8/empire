<script lang="ts">
	import type { Snippet } from "svelte";
	let { children, title }: { children?: Snippet, title: string } = $props();
</script>
<details open>
	<summary>
		<h2>{title}</h2>
	</summary>
	{@render children?.() }
</details>
<style>
	summary {
		display: flex;
		align-items: center;
		gap: 10px;
		cursor: default;
		user-select: none;
	}

	summary::before {
		content: "▶";
	}

	details[open] summary::before {
		transform: rotate(90deg);
	}

	details {
		margin-block: calc(0.83 * 1.5em);
	}

	details[open] summary {
		margin-block-end: calc(0.83 * 1.5em);
	}

	summary h2 {
		margin: 0;
	}
	
</style>