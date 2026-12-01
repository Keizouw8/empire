<script lang="ts">
    import { SvelteMap } from "svelte/reactivity";
	import * as topojson from "topojson-client";
	import type { Topology, GeometryCollection } from "topojson-specification";
	import type { FeatureCollection, Feature, Polygon, MultiPolygon } from "geojson";
	
	import "#lib/styles/global.css";
	import GameMap from "#lib/components/map.svelte";
	import FloatingMenu from "#lib/components/floatingMenu.svelte";
	import ContextMenu, { type Option } from "#lib/components/contextMenu.svelte";
	import type { MapTerritory } from "@empire/shared";

	let contextMenu: ContextMenu | undefined = $state();
	
	let territories: MapTerritory[] = $state([]);
	let territoriesMap = $derived(new SvelteMap(territories.map(t => [t.id, t])));
	let focused: string | null = $state(null);
	let hovering: string | null = $state(null);

	let mode = $state(0); // 0: idle, 1: topojson, 2: map;

	// mode 1
	let topology = $state<Topology | null>(null);
	let availableGroups = $derived(topology?.objects ? Object.keys(topology.objects) : []);
	let territoriesGroup = $state("");
	
	let geojson = $derived.by((): FeatureCollection<Polygon | MultiPolygon> | null => {
		if (!topology || !territoriesGroup || !topology.objects[territoriesGroup]) return null;
		const res = topojson.feature(topology, topology.objects[territoriesGroup] as GeometryCollection) as | Feature<Polygon | MultiPolygon> | FeatureCollection<Polygon | MultiPolygon>;
		if (!res) return null;
		return res.type == "FeatureCollection" ? res : {
			type: "FeatureCollection",
			features: [res]
		};
	});
	
	let columns = $derived(geojson?.features?.length ? Object.keys(geojson.features[0].properties ?? {}) : []);
	let idColumn = $state("");
	let nameColumn = $state("");
	let populationColumn = $state("");

	$effect(function(){
		idColumn;
		focused = null;
		hovering = null;
	});

	async function importTopoJSON(){
		let file = (document.getElementById("topojson") as HTMLInputElement).files?.[0];
		if(!file) return;
		try {
			const parsed = JSON.parse(await file.text()) as Topology;
			if (parsed.type != "Topology" || !parsed.objects) return alert("Uploaded JSON is not a valid TopoJSON Topology.");
			topology = parsed;
			territoriesGroup = Object.keys(parsed.objects)?.[0] ?? "";
			mode = 1;
		} catch (e) {
			console.error(e);
			alert("error importing topojson");
		}
	}

	// mode 2
	async function importMap(){
		
	}

	$effect(function(){
		if(mode == 0) territories = [];
		if(mode == 1){
			if (!geojson || !topology) return void (territories = []);
			let neighbors: number[][] = [];
			const obj = topology.objects?.[territoriesGroup];
			if (obj?.type == "GeometryCollection") neighbors = topojson.neighbors(obj.geometries as any);
			territories = geojson.features.flatMap(function(feature, i) {
				let { geometry, properties } = feature;
				if (!geometry) return [];
				let polys = geometry.type == "Polygon" ? [geometry.coordinates] : geometry.coordinates;
				let path = polys.map(poly => poly.map(ring => "M" + ring.map(pt => `${pt[0]},${pt[1]}`).join("L") + "Z").join(" ")).join(" ");
				return [{
					path,
					id: properties?.[idColumn] ?? feature?.id ?? `${i}`,
					name: properties?.[nameColumn] ?? `Territory ${i}`,
					population: properties?.[populationColumn] || 1,
					neighbors: neighbors[i] ? neighbors[i].map(n => geojson.features[n].properties?.[idColumn] ?? geojson.features[n]?.id ?? `${n}`) : [],
					properties
				}];
			});
		}
		if(mode == 2){
			territories = [];
		}
	});

	function reset(){
		focused = null;
		hovering = null;
		topology = null;
		territoriesGroup = "";
		mode = 0;
	}

	function deleteTerritory(territory: string){
		alert(territory);
	}

	function addNeighbor(territory: string, undirected = true){
		if(!focused) return;
		territoriesMap.get(focused)!.neighbors.push(territory);
		if(undirected && !territoriesMap.get(territory)!.neighbors.includes(focused)) territoriesMap.get(territory)!.neighbors.push(focused);
	}

	function removeNeighbor(territory: string, undirected = true){
		if(!focused) return;
		let focusedNeighborhood = territoriesMap.get(focused)!.neighbors;
		focusedNeighborhood.splice(focusedNeighborhood.indexOf(territory), 1);
		if(!undirected) return;
		let neighborhood = territoriesMap.get(territory)!.neighbors;
		let i = neighborhood.indexOf(focused);
		if(i != -1) neighborhood.splice(i, 1);
	}
</script>
<ContextMenu bind:this={contextMenu} />
<GameMap {territories} bind:focused={focused} bind:hovering={hovering}
	contextTerritory={function(e, territory){
		let options: Option[][] = [
			[ { text: "delete territory", handler: deleteTerritory, value: territory } ]
		];
		if(focused && focused != territory){
			let alreadyNeighbors = territoriesMap.get(focused)?.neighbors.includes(territory);
			options.push([
				{
					text: `${alreadyNeighbors ? "remove" : "add"} undirected neighbor`,
					handler: alreadyNeighbors ? removeNeighbor : addNeighbor,
					value: territory
				},
				{
					text: `${alreadyNeighbors ? "remove" : "add"} directed neighbor`,
					handler: (t: string) => (alreadyNeighbors ? removeNeighbor : addNeighbor)(t, false),
					value: territory
				}
			]);
		}
		contextMenu?.spawnMenu(e, options);
	}}
/>
<FloatingMenu globalClasses="top left" collapsable={true}>
	<h1>map editor</h1>
	{#if mode == 0}
		<label for="csv">upload map csv</label><br>
		<input type="file" accept=".csv,text/csv" name="csv" id="csv">
		<button onclick={importMap}>import map</button><br><br>
		<label for="topojson">upload topojson file</label><br>
		<input type="file" accept=".json,application/json" name="topojson" id="topojson">
		<button onclick={importTopoJSON}>import topojson</button>
	{:else if mode == 1}
		{#if availableGroups.length > 1}
			<label for="layer-select">Layer: </label>
			<select name="layer-select" id="layer-select" bind:value={territoriesGroup}>
				{#each availableGroups as group}
					<option value={group}>{group}</option>
				{/each}
			</select><br>
		{/if}
		<label for="id-column">ID Column: </label>
		<select name="id-column" id="id-column" bind:value={idColumn} >
			<option value="">(Feature ID / Index)</option>
			{#each columns as column}
				<option value="{column}">{column}</option>
			{/each}
		</select><br>
		<label for="name-column">Name Column: </label>
		<select name="name-column" id="name-column" bind:value={nameColumn} >
			<option value="">(Default: Territory N)</option>
			{#each columns as column}
				<option value="{column}">{column}</option>
			{/each}
		</select><br>
		<label for="population-column">Population Column: </label>
		<select name="population-column" id="population-column" bind:value={populationColumn} >
			<option value="">(Default: 1)</option>
			{#each columns as column}
				<option value="{column}">{column}</option>
			{/each}
		</select><br>
		<button onclick={reset}>cancel</button>
	{/if}
</FloatingMenu>
{#if focused}
	{@const territory = territoriesMap.get(focused)! }
	<FloatingMenu globalClasses="top right">
		<h2>{territory.name}</h2>
		<i>{territory.id}</i>
		<h3>properties</h3>
		<h4>name</h4>
		<input bind:value={
			() => territory.name,
			(value: string) => { territory.name = value; }
		} />
		<h4>id</h4>
		<input bind:value={
			() => territory.id,
			(value: string) => {
				if (!value) value = "territory";
				territory.id = value;
				focused = value;
			}
		} />
		<h4>population</h4>
		<input type="number" bind:value={
			() => territory.population,
			(value: number) => { territory.population = value; }
		}/>
		<h4>neighbors</h4>
		<span>{territory.neighbors.map(n => territories.find(t => t.id == n)?.name).join(", ")}</span>
		{#if territory.properties}
			<h3>metadata</h3>
			<table>
				<thead>
					<tr>
						<th>key</th>
						<th>value</th>
					</tr>
				</thead>
				<tbody>
					{#each Object.entries(territory.properties) as [key, value]}
						<tr>
							<td>{key}</td>
							<td data-number={typeof value == "number"}>{value}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</FloatingMenu>
{/if}
{#if hovering}
	{@const territory = territoriesMap.get(hovering)! }
	<FloatingMenu globalClasses="bottom right">
		<h2>{territory.name}</h2>
		<i>{territory.id}</i>
		<h3>Population</h3>
		<p>{territory.population}</p>
		<h3>neighbors</h3>
		<span>{territory.neighbors.map(n => territories.find(t => t.id == n)?.name).join(", ")}</span>
	</FloatingMenu>
{/if}
<style>
	table, th, td {
		border: 1px solid black;
		border-collapse: collapse;
	}
	
	td[data-number=true] {
		text-align: right;
	}
</style>