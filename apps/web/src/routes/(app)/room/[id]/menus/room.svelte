<script lang="ts">
    import type { RoomInfo } from "@empire/shared";
    import CollapsableMenu from "#lib/components/collapsableMenu.svelte";
    import type RoomSocket from "#lib/socket/roomSocket.ts";
    import { importBytes, type Map } from "@empire/map-format";

	let { user, roomInfo, socket }: { user: App.Locals["user"], roomInfo: RoomInfo, socket: RoomSocket | null } = $props();

	let isOwner = $derived(roomInfo.ownerId == user.id);

	let mapFileInput: HTMLInputElement | null = $state(null);
	
	async function leaveRoom(){
		await fetch(`/api/room/${roomInfo.id}/leave`, { method: "POST" });
		try {
			let res = await fetch(`/api/room/${roomInfo.id}/leave`, { method: "POST" });
			if(!res.ok) throw new Error((await res.json() as { message: string })?.message ?? `Request failed with status ${res.status}`);
		} catch (error) {
			alert(error instanceof Error ? error.message : "Failed to leave room");
		}
	}

	async function deleteRoom(){
		if(prompt(`Write "${roomInfo.name}" to confirm deletion`) != roomInfo.name) return;
		await fetch(`/api/room/${roomInfo.id}/delete`, { method: "POST" });
	}

	async function changeRoomName(name: string){
		await fetch(`/api/room/${roomInfo.id}/set-name`, {
			method: "POST",
			body: JSON.stringify({ name }),
			headers: { "Content-Type": "application/json" }
		});
	}

	function setMap(){
		if(!mapFileInput) return;
		mapFileInput.click();
	}

	$effect(function(){
		if(!mapFileInput) return;
		mapFileInput.addEventListener("change", async function(){
			if (!mapFileInput || !mapFileInput.files || mapFileInput.files.length < 1) return;
			let [file] = mapFileInput.files;
			try {
				let bytes = await file.bytes();
				let map: Map = importBytes(bytes);
				socket?.send("map_set", map);
			} catch (e) {
				console.error(e);
				alert("error importing map file");
			}
		});
	});
</script>
{#if isOwner}
	<h1 onblur={e => changeRoomName(e.currentTarget.innerText)} onkeydown={e => e.key == "Enter" && e.currentTarget.blur()} bind:innerText={roomInfo.name} contenteditable></h1>
	<CollapsableMenu title="room settings">
		<button onclick={deleteRoom}>delete room</button>
		<button onclick={setMap}>set map</button>
		<button onclick={() => socket?.send("map_partition")}>split map</button>
		<input type="file" accept=".em" bind:this={mapFileInput} hidden>
	</CollapsableMenu>
{:else}
	<h1>{roomInfo.name}</h1>
	<button onclick={leaveRoom}>leave room</button>
{/if}