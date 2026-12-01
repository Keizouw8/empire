<script lang="ts">
	import { dev } from "$app/env";
	import { type RoomInfo } from "@empire/shared";

	import Spinner from "#lib/components/spinner.svelte";
    import GameMap from "#lib/components/map.svelte";
    import FloatingMenu from "#lib/components/floatingMenu.svelte";
    import CollapsableMenu from "#lib/components/collapsableMenu.svelte";

    import Room from "./menus/room.svelte";
    import Members from "./menus/members.svelte";
    import Socket from "#lib/socket/socket.js";

	let { data } = $props();

	// svelte-ignore state_referenced_locally
	let roomInfo: RoomInfo = $state(data.room);
	
	let socket: Socket | null = $state(null);
	let isConnected = $derived(socket != null);

	$effect(function(){
		let ws = new Socket(dev ? `http://localhost:8787/${data.room.id}?userId=${data.user.id}` : `/room/${data.room.id}/ws`)
			.onopen(s => socket = s)
			.onclose(() => socket = null)
			.on("leave", () => window.location.href = "/")
			.on("info", ({ info }) => roomInfo = info)
			.on("echo", ({ message }) => console.log(message))
			.on("pong", () => console.log("pong"));
		return () => ws.close();
	});

	$effect(function(){
		document.body.inert = !isConnected;
		return () => document.body.inert = false;
	});
</script>
<GameMap />
<FloatingMenu globalClasses="top left" menuStyles="max-height: calc(100vh - 40px)" collapsable={true}>
	<Room user={data.user} {roomInfo} />
	<CollapsableMenu title="members">
		<Members user={data.user} {roomInfo} />
	</CollapsableMenu>
</FloatingMenu>
{#if !isConnected}
	<Spinner />
{/if}