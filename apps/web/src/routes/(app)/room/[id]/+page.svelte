<script lang="ts">
	import { dev } from "$app/env";
	
	import { type MapTerritory, type RoomInfo } from "@empire/shared";
    import Socket from "#lib/socket/socket.js";
    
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
	
	let socket: Socket | null = $state(null);
	let isConnected = $derived(socket != null);

	$effect(function(){
		let ws = new Socket(dev ? `http://localhost:8787/${data.room.id}?userId=${data.user.id}` : `/room/${data.room.id}/ws`)
			.onopen(s => socket = s)
			.onclose(() => socket = null)
			.on("map", (map) => territories = map)
			.on("leave", () => window.location.href = "/")
			.on("info", info => roomInfo = info)
			.on("echo", ({ message }) => console.log(message))
			.on("pong", () => console.log("pong"));
		return () => ws.close();
	});

	$effect(function(){
		document.body.inert = !isConnected;
		return () => document.body.inert = false;
	});
</script>
<GameMap {territories} />
<FloatingMenu globalClasses="top left" menuStyles="max-height: calc(100vh - 40px)" collapsable={true}>
	<Room {user} {roomInfo} {socket} />
	<CollapsableMenu title="members">
		<Members {user} {roomInfo} />
	</CollapsableMenu>
	<CollapsableMenu title="empires">
		<Empires {user} {roomInfo} {socket} />
	</CollapsableMenu>
</FloatingMenu>
{#if !isConnected}
	<Spinner />
{/if}