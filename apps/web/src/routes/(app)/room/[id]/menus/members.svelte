<script lang="ts">
    import ProfilePicture from "#lib/components/profilePicture.svelte";
    import multiOptionSelect from "#lib/multiOptionSelect.ts";
    import type { RoomInfo } from "@empire/shared";

    let { user, roomInfo }: { user: App.Locals["user"], roomInfo: RoomInfo } = $props();
   
	let isOwner = $derived(roomInfo.ownerId == user.id);

	async function transferOwnership(){
		let user = await multiOptionSelect({
			title: "Transfer ownership to:",
			options: roomInfo.members.map(m => ({ text: `${m.name} - ${m.email}`, value: m.id }))
		});
		if (!user) return;
		try {
			let res = await fetch(`/api/room/${roomInfo.id}/transfer-ownership`, {
				method: "POST",
				body: JSON.stringify({ user }),
				headers: { "Content-Type": "application/json" }
			});
			if(!res.ok) throw new Error((await res.json() as { message: string })?.message ?? `Request failed with status ${res.status}`);
			let { success, email: e, username }: { success: boolean, email: string, username: string } = await res.json();
			if(!success) throw new Error("Failed to transfer ownership");
			alert(`Transfered room to ${e}: ${username}`);
		} catch (error) {
			alert(error instanceof Error ? error.message : "Failed to transfer ownership");
		}
	}

    async function kickMember(){
  		let user = await multiOptionSelect({
			title: "Kick:",
			options: roomInfo.members.map(m => ({ text: `${m.name} - ${m.email}`, value: m.id }))
		});
		if (!user) return;
		try {
			let res = await fetch(`/api/room/${roomInfo.id}/kick-member`, {
				method: "POST",
				body: JSON.stringify({ user }),
				headers: { "Content-Type": "application/json" }
			});
			if(!res.ok) throw new Error((await res.json() as { message: string })?.message ?? `Request failed with status ${res.status}`);
			let { success, email: e, username }: { success: boolean, email: string, username: string } = await res.json();
			if(!success) throw new Error("Failed to kick member");
			alert(`Kicked ${e}: ${username}`);
		} catch (error) {
			alert(error instanceof Error ? error.message : "Failed to kick member");
		}
	}

	async function addMember(){
   		let email = prompt("User email")
		if (!email) return;
		try {
			let res = await fetch(`/api/room/${roomInfo.id}/add-member`, {
				method: "POST",
				body: JSON.stringify({ email }),
				headers: { "Content-Type": "application/json" }
			});
			if(!res.ok) throw new Error((await res.json() as { message: string })?.message ?? `Request failed with status ${res.status}`);
			let { success, email: e, username }: { success: boolean, email: string, username: string } = await res.json();
			if(!success) throw new Error("Failed to add member");
			alert(`Added ${e}: ${username}`);
		} catch (error) {
			alert(error instanceof Error ? error.message : "Failed to add member");
		}
	}
</script>
{#if isOwner}
	<button onclick={transferOwnership}>transfer ownership</button>
	<button onclick={addMember}>add member</button>
	<button onclick={kickMember}>kick member</button>
{/if}
{#each roomInfo.members as member}
	<div style="display: flex; align-items: center;">
		<ProfilePicture user={member} />
		<span>
			{member.name}
			{#if member.id == user.id}
				(you)
			{/if}
			{#if member.id == roomInfo.ownerId}
				👑
			{/if}
		</span>
	</div>
{/each}