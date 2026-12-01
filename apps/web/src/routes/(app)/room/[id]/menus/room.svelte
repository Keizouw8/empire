<script lang="ts">
    import type { RoomInfo } from "@empire/shared";
    import CollapsableMenu from "#lib/components/collapsableMenu.svelte";

	let { user, roomInfo }: { user: any, roomInfo: RoomInfo } = $props();

	let isOwner = $derived(roomInfo.ownerId == user.id);
	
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
</script>
{#if isOwner}
	<h1 onblur={e => changeRoomName(e.currentTarget.innerText)} onkeydown={e => e.key == "Enter" && e.currentTarget.blur()} bind:innerText={roomInfo.name} contenteditable></h1>
	<CollapsableMenu title="room settings">
		<button onclick={deleteRoom}>delete room</button>
	</CollapsableMenu>
{:else}
	<h1>{roomInfo.name}</h1>
	<button onclick={leaveRoom}>leave room</button>
{/if}