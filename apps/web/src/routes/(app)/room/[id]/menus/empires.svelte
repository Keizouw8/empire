<script lang="ts">
	import type Socket from "#lib/socket/socket.ts";
	import type { Empire, RoomInfo, RoomMember } from "@empire/shared";
	
	import CollapsableMenu from "#lib/components/collapsableMenu.svelte";
	import UserSpan from "#lib/components/userSpan.svelte";
    import { spawnMenu, type Option } from "#lib/components/contextMenu.svelte";

	interface Props {
		socket: Socket | null;
		user: App.Locals["user"];
		roomInfo: RoomInfo;
		empires: Empire[];
		membersMap: Map<string, RoomMember>
	}
	
	let { socket, user, roomInfo, empires, membersMap }: Props = $props();

	let isOwner = $derived(roomInfo.ownerId == user.id);

	function createEmpire(){
		let name = prompt("Name:");
		if(!name) return;
		socket?.send("empire_create", { message: name });
	}
</script>
<button onclick={createEmpire}>create empire</button>
{#each empires as empire}
	<CollapsableMenu title={empire.name} headingStyle="color: {empire.color}" level={3} oncontextmenu={function(e){
		let options: Option[][] = [];
		if(empire.members.includes(user.id)) options.push([{ text: "leave", handler: () => socket?.send("empire_leave", { message: empire.id }) }]);
		else options.push([{ text: "join", handler: () => socket?.send("empire_join", { message: empire.id }) }]);
		if(empire.ownerId == user.id || roomInfo.ownerId == user.id) options.push([
			{ text: "transfer ownership", handler: () => {} },
			{ text: "rename", handler: () => {} },
			{ text: "delete", handler: () => {} }
		]);
		spawnMenu(e, options);
	}}>
		<p>emperor:
			{#if empire.ownerId}
				<UserSpan user={membersMap.get(empire.ownerId)!} uuid={user.id} />
			{:else}
				<button>claim</button>
			{/if}
		</p>
		<p>color: <input type="color" bind:value={empire.color}></p>
		<CollapsableMenu title="members" level={4}>
			<p>
				{#each empire.members as member, i}
					{#if i} , {/if}
					<UserSpan user={membersMap.get(member)!} uuid={user.id} />
				{:else}
					nobody
				{/each}
			</p>
		</CollapsableMenu>
	</CollapsableMenu>
{/each}