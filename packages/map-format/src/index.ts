import { create, toBinary, fromBinary, type Message } from "@bufbuild/protobuf";
import {
	MapSchema,
	type Territory as P_Territory,
	type Edge as P_Edge,
	type Map as P_Map
} from "./gen/map/v1/map_pb";

type StripMessage<T> = T extends Message ?
	{ [K in keyof Omit<T, keyof Message>]: StripMessage<T[K]> } :
	T extends Array<infer U> ? StripMessage<U>[] : T;

export type Territory = StripMessage<P_Territory>;
export type Edge = StripMessage<P_Edge>;
export type Map = StripMessage<P_Map>;

export function exportBytes(map: Map) {
	return toBinary(MapSchema, create(MapSchema, map));
}

export function importBytes(bytes: Uint8Array) {
	return fromBinary(MapSchema, bytes);
}