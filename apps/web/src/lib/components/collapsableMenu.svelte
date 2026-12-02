<script lang="ts">
	import type { Snippet } from "svelte";
	
	let { children, title, style, headingStyle, oncontextmenu, level = 2 }: {
		children?: Snippet;
		title: string;
		level?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
		style?: string;
		headingStyle?: string;
		oncontextmenu?: (event: MouseEvent) => any;
	} = $props();

	let headingMargins = ["1em", "calc(0.67 * 2em)", "calc(0.83 * 1.5em)", "1.17em", "calc(1.33 * 1em)", "calc(1.67 * 0.83em)", "calc(2.33 * 0.67em)"]; 
</script>
<details {style} style:--heading-margin={headingMargins[level]} open>
	<summary {oncontextmenu}>
		<svelte:element this={level ? `h${level}` : "p"} style={headingStyle} class="heading">{title}</svelte:element>
	</summary>
	{@render children?.() }
</details>
<style>
	summary {
		display: flex;
		align-items: center;
		gap: 5px;
		cursor: default;
		user-select: none;
	}

	summary::before {
		content: "▶";
		font-size: 10px;
	}

	details[open] > summary::before {
		transform: rotate(90deg);
	}

	details {
		margin-block: var(--heading-margin);
	}

	details[open] > summary {
		margin-block-end: var(--heading-margin);
	}

	summary .heading {
		margin: 0;
	}
</style>