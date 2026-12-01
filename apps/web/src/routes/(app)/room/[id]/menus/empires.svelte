<script lang="ts">
    import type Socket from "#lib/socket/socket.ts";
    import type { RoomInfo } from "@empire/shared";

    let { user, roomInfo, socket }: { user: App.Locals["user"], roomInfo: RoomInfo, socket: Socket | null } = $props();
   
	let isOwner = $derived(roomInfo.ownerId == user.id);
</script>
<button>create empire</button>