<script lang="ts">
    import type { RoomMember } from "@empire/shared";
    import { hideModal, showModal } from "./floatingModal.svelte";
    import ProfilePicture from "./profilePicture.svelte";

	let { user, uuid = "" }: {
		user: RoomMember
		uuid?: string;
	} = $props();
</script>
{#snippet modal()}
	<div style="display: flex; flex-direction: column;">
		<div style="display: flex; flex-direction: row; align-items: center; gap: 5px">
			<ProfilePicture {user} />
			<h3 style="margin: 0">
				{user.name}
			</h3>
		</div>
		<p>{user.email}</p>
	</div>
{/snippet}
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span onpointerover={() => showModal(modal)} onpointerleave={() => hideModal(modal)} style="text-decoration: {user.id == uuid ? "underline" : "none"}" >
	{user.name}
</span>