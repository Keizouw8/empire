<script lang="ts">
	import { dev } from "$app/env";
	
	import type { Empire, GameTerritory, MapTerritory, RoomInfo } from "@empire/shared";
    import RoomSocket from "#lib/socket/roomSocket.ts";
    
	import Spinner from "#lib/components/spinner.svelte";
    import GameMap from "#lib/components/map.svelte";
    import FloatingMenu from "#lib/components/floatingMenu.svelte";
    import CollapsableMenu from "#lib/components/collapsableMenu.svelte";

    import Room from "./menus/room.svelte";
    import Empires from "./menus/empires.svelte";
    import Members from "./menus/members.svelte";

	let { data } = $props();

	// svelte-ignore state_referenced_locally
	let roomInfo: RoomInfo = $state(data.room);
	let user = $derived(data.user);
	let territories: MapTerritory[] = $state([]);
	let empires: Empire[] = $state([]);
	let board: GameTerritory[] = $state([]);

	let membersMap = $derived(new Map(roomInfo.members.map(m => [m.id, m])));
	let territoriesMap = $derived(new Map(territories.map(t => [t.id, t])));
	let boardMap = $derived(new Map(board.map(t => [t.id, t])));

	let colorMap = $derived(Object.fromEntries(board.map(t => [t.id, t?.empire?.color])));
	
	let socket: RoomSocket | null = $state(null);
	let isConnected = $derived(socket != null);

	$effect(function(){
		let ws = new RoomSocket(dev ? `http://localhost:8787/${data.room.id}?userId=${data.user.id}` : `/room/${data.room.id}/ws`)
			.onopen(s => socket = s)
			.onclose(() => socket = null)
			.on("board", b => board = b)
			.on("map", t => territories = t)
			.on("empires", e => empires = e)
			.on("leave", () => window.location.href = "/")
			.on("info", info => roomInfo = info)
			.on("message", ({ message }) => [console.log, alert].map(f => f(message)))
			.on("pong", () => console.log("pong"));
		return () => ws.close();
	});

	$effect(function(){
		document.body.inert = !isConnected;
		return () => document.body.inert = false;
	});
</script>
<GameMap {territories} {colorMap} />
<FloatingMenu globalClasses="top left" menuStyles="max-height: calc(100vh - 40px)" collapsable={true}>
	<Room {socket} {user} {roomInfo} />
	<CollapsableMenu title="members">
		<Members {user} {roomInfo} />
	</CollapsableMenu>
	<CollapsableMenu title="empires">
		<Empires {socket} {user} {roomInfo} {empires} {membersMap} />
	</CollapsableMenu>
</FloatingMenu>
{#if !isConnected}
	<Spinner />
{/if}