<script lang="ts">
    import { SvelteMap } from "svelte/reactivity";
    import type { MapTerritory } from "@empire/shared";
    import * as d3 from "d3-selection";
    import { zoom } from "d3-zoom";

	interface Props {
		territories?: MapTerritory[];
		focused?: string;
		hovering?: string;
		colorMap?: { [key: string]: string | undefined };
		clickTerritory?: (event: MouseEvent, territory: string) => any;
		hoverTerritory?: (event: PointerEvent, territory: string) => any;
		contextTerritory?: (event: MouseEvent, territory: string) => any;
	}
	
	let {
		territories = [], clickTerritory, hoverTerritory, contextTerritory, colorMap = {},
		focused = $bindable(undefined),
		hovering = $bindable(undefined)
	}: Props = $props();

	let territoriesMap = $derived(new SvelteMap(territories.map(t => [t.id, t])));
	let neighbors = $derived(territoriesMap.get(focused || "")?.neighbors || []);

	function ordinance(territory: string){
		if(territory == focused) return 3;
		if(territory == hovering) return 2;
		if(neighbors.some(n => n.id == territory)) return 1;
		return 0;
	}
	
	let orderedTerritories = $derived(territories.toSorted((a, b) => ordinance(a.id) - ordinance(b.id)));
	
	let panning = $state(false);
	let group: SVGGElement | null = $state(null);

	function zoomAction(node: SVGSVGElement){
		let zoomBehavior = zoom<SVGSVGElement, unknown>()
			.scaleExtent([0.002, 500])
			.on("start", () => panning = true)
			.on("end", () => panning = false)
			.on("zoom", e => d3.select(group)
				.attr("transform", e.transform)
				.style("--zoom", e.transform.k)
			);
		d3.select(node).call(zoomBehavior);
	}

	function onclick(e: MouseEvent){
		if(focused == hovering) return focused = undefined;
		focused = hovering;
		if(focused) clickTerritory?.(e, focused);
	}

	function oncontextmenu(e: MouseEvent){
		if(hovering) contextTerritory?.(e, hovering);
	}
	
	function onpointermove(e: PointerEvent){
		if(panning) return;
		let target = (e.target as SVGElement).closest<SVGPathElement>("path.territory");
		if(!target) return hovering = undefined;
		if(hovering == target.dataset.id) return;
		hovering = target.dataset.id;
		if(hovering) hoverTerritory?.(e, hovering);
	}
	
	function onpointerleave(){
		if(panning) return;
		hovering = undefined;
	}
</script>
<div class="background">
	{#if territories.length }
		<!-- svelte-ignore a11y_click_events_have_key_events,a11y_no_static_element_interactions -->
		<svg use:zoomAction viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" {onclick} {onpointermove} {onpointerleave} {oncontextmenu}>
			<g bind:this={group}>
				{#each orderedTerritories as territory}
					{#if territory.id == focused}
						<path d={territory.path} class="focus-highlight"></path>
					{/if}
					<path style:--bg-color={colorMap[territory.id]} class="territory" d={territory.path}
						data-id={territory.id}
						data-focused={territory.id == focused}
						data-hovering={territory.id == hovering}
						data-neighbor={neighbors.some(n => n.id == territory.id)}
					></path>
				{/each}
			</g>
		</svg>
	{/if}
</div>
<style>
	svg{
		width: 100vw;
		height: 100vh;
	}
	
	.territory{
		fill: var(--bg-color, white);
		stroke: black;
		stroke-width: 1;
		fill-rule: evenodd;
		vector-effect: non-scaling-stroke;
	}

	g:has(.territory[data-focused=true])
	.territory:not([data-focused=true]):not([data-neighbor=true]):not([data-hovering=true]) {
		filter: brightness(0.9) saturate(0.75);
	}

	.territory[data-neighbor=true]:not([data-hovering=true]){
		stroke-width: 2;
		stroke-dasharray: 20 10;
	}

	.territory[data-hovering=true]{
		stroke-width: 3;
	}	

	.territory[data-focused=true]{
		stroke-width: 4;
	}

	.focus-highlight{
		vector-effect: non-scaling-stroke;
		stroke: white;
		stroke-width: 8;
		filter: drop-shadow(0 0 calc(5px / var(--zoom, 1)) rgba(0, 0, 0, 0.3));
	}
	
	.background{
		position: fixed;
		inset: 0;
		background: gainsboro;
	}
</style>