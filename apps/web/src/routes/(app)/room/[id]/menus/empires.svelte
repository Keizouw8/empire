<script lang="ts">
	import type RoomSocket from "#lib/socket/roomSocket.ts";
	import type { Empire, RoomInfo, RoomMember } from "@empire/shared";
	
	import CollapsableMenu from "#lib/components/collapsableMenu.svelte";
	import UserSpan from "#lib/components/userSpan.svelte";
    import { spawnMenu, type Option } from "#lib/components/contextMenu.svelte";
    import { modal } from "#lib/components/dialogModal.svelte";
    import { multiPrompt } from "#lib/components/multiOptionSelect.svelte";

	interface Props {
		socket: RoomSocket | null;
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
{#snippet setInfo({ name, color }: { name: string, color: string })}
	<label>name: <input name="name" value={name}></label><br>
	<label>color: <input name="color" type="color" value={color}></label><br>
	<button value="submit">submit</button>
{/snippet}
<button onclick={createEmpire}>create empire</button>
{#each empires as empire}
	<CollapsableMenu title={empire.name} headingStyle="color: {empire.color}" level={3} oncontextmenu={function(e){
		let options: Option[][] = [];
		if(empire.members.includes(user.id)) options.push([{ text: "leave", handler: () => socket?.send("empire_leave", { message: empire.id }) }]);
		else options.push([{ text: "join", handler: () => socket?.send("empire_join", { message: empire.id }) }]);
		if(empire.ownerId == user.id || roomInfo.ownerId == user.id) options.push([
			{ text: "transfer ownership", async handler() {
				let owner = await multiPrompt({
					title: "transfer ownership",
					options: empire.members.map(m => ({ text: `${membersMap.get(m)!.name} - ${membersMap.get(m)!.email}`, value: m }))
				});
				if(owner) socket?.send("empire_transfer", { empire: empire.id, owner });
			} },
			{ text: "set info", async handler() {
				let info: { name: string, color: string } | "" = await modal(setInfo, { name: empire.name, color: empire.color }) as any;
				if (info) socket?.send("empire_info", { empire: empire.id, ...info });
			} },
			{ text: "delete", handler: () => socket?.send("empire_delete", { message: empire.id }) }
		]);
		spawnMenu(e, options);
	}}>
		<p>emperor:
			{#if empire.ownerId}
				<UserSpan user={membersMap.get(empire.ownerId)!} uuid={user.id} />
			{:else}
				<button onclick={() => socket?.send("empire_claim", { message: empire.id })}>claim</button>
			{/if}
		</p>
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