import { type Map } from "@empire/map-format";
import type { Empire, GameTerritory, MapTerritory } from "./game";

export type ClientMessage = EventMessage<ClientPayloads>;
export type ServerMessage = EventMessage<ServerPayloads>;

type EventMessage<T> = {
	[K in keyof T]: T[K] extends void ? { event: K; payload?: undefined } : { event: K; payload: T[K] };
}[keyof T];

export interface ClientPayloads {
	ping: void;
	echo: StringPayload;
	map_set: Map;
	map_partition: void;
	empire_create: StringPayload;
	empire_delete: NumberPayload;
	empire_info: EmpireInfoPayload;
	empire_claim: NumberPayload;
	empire_join: NumberPayload;
	empire_leave: NumberPayload;
	empire_transfer: EmpireTransferPayload;
};

export interface ServerPayloads {
	pong: void;
	leave: void;
	message: StringPayload;
	info: RoomInfo;
	map: MapTerritory[];
	empires: Empire[];
	board: GameTerritory[];
};

export interface EmpireTransferPayload {
	empire: number;
	owner: string;
};

export interface EmpireInfoPayload {
	empire: number;
	name: string;
	color: string;
};

export interface RoomInfo {
	id: string;
	name: string;
	ownerId: string;
	members: RoomMember[];
};

export interface RoomMember {
	id: string;
	name: string;
	email: string;
	image: string | null;
};

export interface StringPayload {
	message: string;
};

export interface NumberPayload {
	message: number;
};