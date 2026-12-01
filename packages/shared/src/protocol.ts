import { type Map } from "@empire/map-format";
import { MapTerritory } from "./game";

export type ClientMessage = EventMessage<ClientPayloads>;
export type ServerMessage = EventMessage<ServerPayloads>;

type EventMessage<T> = {
	[K in keyof T]: T[K] extends void ? { event: K; payload?: undefined } : { event: K; payload: T[K] };
}[keyof T];

export interface ClientPayloads {
	ping: void;
	echo: EchoPayload;
	set_map: Map;
};
	
export interface ServerPayloads {
	pong: void;
	leave: void;
	echo: EchoPayload;
	info: RoomInfo;
	map: MapTerritory[];
};

export interface EchoPayload {
	message: string;
};

export type ColorsPayload = { [key: string]: string };

export interface RoomMember {
	id: string;
	name: string;
	email: string;
	image: string | null;
}
 
export interface RoomInfo {
	id: string;
	name: string;
	ownerId: string;
	members: RoomMember[];
}
