import type { ClientPayloads, ServerMessage, ServerPayloads } from "@empire/shared";
import EventEmitter from "eventemitter3";

type ServerEvents = { [K in keyof ServerPayloads]: ServerPayloads[K] extends void ? [] : [payload: ServerPayloads[K]] };

export default class RoomSocket extends EventEmitter<ServerEvents>{
	ws: WebSocket;
	
	constructor(url: string) {
		super();
		this.ws = new WebSocket(url);
		this.ws.onmessage = ({ data }) => {
			let message: ServerMessage = JSON.parse(data);
			this.emit(message.event, message.payload as any);
		}
	}

	send<E extends keyof ClientPayloads>(event: E, ...[payload]: ClientPayloads[E] extends void ? [payload?: undefined] : [payload: ClientPayloads[E]]){
		this.ws.send(JSON.stringify({ event, payload }));
	}
	
	onopen(callback: (socket: RoomSocket) => any) {
		this.ws.onopen = () => callback(this);
		return this;
	}

	onclose(callback: (socket: RoomSocket) => any) {
		this.ws.onclose = () => callback(this);
		return this;
	}

	close() {
		this.ws.close();
		this.removeAllListeners();
	}
}