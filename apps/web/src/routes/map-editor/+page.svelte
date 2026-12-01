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
	import { exportBytes, importBytes, type Territory, type Edge, type Map } from "@empire/map-format";
    import multiOptionSelect from "#lib/multiOptionSelect.ts";

	let contextMenu: ContextMenu | undefined = $state();
	
	let territories: (MapTerritory & { properties?: Record<string, any> | null })[] = $state([]);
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
		let file = (document.getElementById("mapfile") as HTMLInputElement).files?.[0];
		if(!file) return;
		try {
			let bytes = await file.bytes();
			let map: Map = importBytes(bytes);
			territories = map.territories.map(t => ({
				...t,
				neighbors: map.edges.filter(e => e.from == t.id).map(e => ({ id: e.to, length: e.length }))
			}));
			mode = 2;
		} catch (e) {
			console.error(e);
			alert("error importing map file");
		}
	}

	$effect(function(){
		if(mode == 0) territories = [];
		if(mode == 1){
			if (!geojson || !topology) return void (territories = []);
			let neighbors: number[][] = [];
			const obj = topology.objects?.[territoriesGroup];
			if (obj?.type == "GeometryCollection") neighbors = topojson.neighbors(obj.geometries as any);

			function generateId(i: number){
				return geojson!.features[i].properties?.[idColumn] ?? geojson!.features[i]?.id ?? `${i}`
			}
			
			territories = geojson.features.flatMap(function(feature, i) {
				let { geometry, properties } = feature;
				if (!geometry) return [];
				let polys = geometry.type == "Polygon" ? [geometry.coordinates] : geometry.coordinates;
				let path = polys.map(poly => poly.map(ring => "M" + ring.map(pt => `${pt[0]},${pt[1]}`).join("L") + "Z").join(" ")).join(" ");
				return [{
					path,
					id: generateId(i),
					name: properties?.[nameColumn] ?? `Territory ${i}`,
					population: properties?.[populationColumn] || 1,
					neighbors: neighbors[i] ? neighbors[i].map(n => ({ id: generateId(n), length: 1 })) : [],
					properties
				}];
			});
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
		territoriesMap.get(focused)!.neighbors.push({ id: territory, length: 1 });
		if(undirected && !territoriesMap.get(territory)!.neighbors.some(n => n.id == focused)) territoriesMap.get(territory)!.neighbors.push({ id: focused, length: 1});
	}

	function removeNeighbor(territory: string, undirected = true){
		if(!focused) return;
		let focusedNeighborhood = territoriesMap.get(focused)!.neighbors;
		focusedNeighborhood.splice(focusedNeighborhood.findIndex(n => n.id == territory), 1);
		if(!undirected) return;
		let neighborhood = territoriesMap.get(territory)!.neighbors;
		let i = neighborhood.findIndex(n => n.id == focused);
		if(i != -1) neighborhood.splice(i, 1);
	}

	function exportMap(){
		let protoTerritories: Territory[] = territories.map(t => ({
			id: t.id,
			name: t.name,
			population: Math.round(+t.population),
			path: t.path
		}));
		let protoEdges: Edge[] = territories.flatMap(t => t.neighbors.map(n => ({ from: t.id, to: n.id, length: n.length })));
		
		let a = document.createElement("a");
		a.href = URL.createObjectURL(new Blob(
			[exportBytes({ territories: protoTerritories, edges: protoEdges })],
			{ type: "application/octet-stream" }
		));
		a.download = "map.em";
		
		document.body.appendChild(a);
		a.click();
		
		document.body.removeChild(a);
		URL.revokeObjectURL(a.href);
	}
</script>
<ContextMenu bind:this={contextMenu} />
<GameMap {territories} bind:focused={focused} bind:hovering={hovering}
	contextTerritory={function(e, territory){
		let options: Option[][] = [
			[ { text: "delete territory", handler: deleteTerritory, value: territory } ]
		];
		if(focused && focused != territory){
			let alreadyNeighbors = territoriesMap.get(focused)?.neighbors.some(n => n.id == territory);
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
		<label for="mapfile">upload map file (.em)</label><br>
		<input type="file" accept=".em" name="mapfile" id="mapfile">
		<button onclick={importMap}>import map</button><br><br>
		<label for="topojson">upload topojson file (.json)</label><br>
		<input type="file" accept=".json,application/json" name="topojson" id="topojson">
		<button onclick={importTopoJSON}>import topojson</button>
	{/if}
	{#if mode == 1}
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
	{/if}
	{#if mode != 0}
		<button onclick={exportMap}>export</button><button onclick={reset}>cancel</button>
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
				territories.filter(t => t.neighbors.some(n => n.id == focused)).forEach(function(t){
					t.neighbors.filter(n => n.id == focused)[0].id = value;
				});
				focused = value;
			}
		} />
		<h4>population</h4>
		<input type="number" bind:value={
			() => territory.population,
			(value: number) => { territory.population = value; }
		}/>
		<h4>neighbors</h4>
		<table>
			<tbody>
				{#each territory.neighbors as neighbor, i}
					<tr>
						<td>{territoriesMap.get(neighbor.id)?.name}</td>
						<td><input type="number" bind:value={neighbor.length}></td>
						<td><button onclick={() => removeNeighbor(neighbor.id)}>remove undirected</button></td>
						<td><button onclick={() => removeNeighbor(neighbor.id, false)}>remove directed</button></td>
					</tr>
				{/each}
			</tbody>
		</table>
		<button onclick={async () => {
			let neighbor = await multiOptionSelect({ title: "Select neighbor: ", options: territories.map(t => ({ text: `${t.name} (${t.id})`, value: t.id })) });
			if(neighbor) addNeighbor(neighbor);
		}}>add undirected neighbor</button>
		<button onclick={async () => {
			let neighbor = await multiOptionSelect({ title: "Select neighbor: ", options: territories.map(t => ({ text: `${t.name} (${t.id})`, value: t.id })) });
			if(neighbor) addNeighbor(neighbor, false);
		}}>add directed neighbor</button>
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
		<span>{territory.neighbors.map(n => `${territoriesMap.get(n.id)?.name} (${n.length})`).join(", ")}</span>
	</FloatingMenu>
{/if}
<style>
	table, th, td {
		border: 1px solid black;
		border-collapse: collapse;
	}

	td input, td button {
		width: 100%;
		box-sizing: border-box;
		margin: none;
		border: none;
		outline: none;
	}
	
	td[data-number=true] {
		text-align: right;
	}
</style>