import { DurableObject } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/durable-sqlite";
import { migrate } from "drizzle-orm/durable-sqlite/migrator";
import { getDB, type RoomWithMembers } from "@empire/web-db";
import type { ClientPayloads, StringPayload, Empire, MapTerritory, ServerPayloads, ClientMessage, NumberPayload, EmpireInfoPayload, EmpireTransferPayload } from "@empire/shared";
import { relations, migrations, territories, territoryEdges, empires, empireMembers, players } from "@empire/game-db";
import type { Map } from "@empire/map-format";
import { SQLiteInsertValue, SQLiteTable } from "drizzle-orm/sqlite-core";
import { and, eq, isNull, notInArray } from "drizzle-orm";
import splitTerritories from "./splitTerritories";

export type ClientHandlers = {
	[K in keyof ClientPayloads as `on_${K}`]: (ctx: WebSocket, payload: ClientPayloads[K]) => any;
};

export class GameRoom extends DurableObject implements ClientHandlers {
	dev: boolean;
	info!: RoomWithMembers;
	d1!: ReturnType<typeof getDB>;
	db = drizzle(this.ctx.storage, { relations });

	async on_map_partition(ws: WebSocket) {
		if (this.info.ownerId != this.getUUID(ws)) return;
		let map = (await this.db.query.territories.findMany({
			columns: {
				id: true,
				maxPopulation: true
			},
			with: {
				neighbors: true
			}
		})).map(({ id, maxPopulation: population, neighbors }) => ({ id, population, neighbors: neighbors.map(n => n.toId) }));
		let empires = (await this.db.query.empires.findMany({ columns: { id: true } })).map(e => e.id);
		let assignments = splitTerritories(empires, map);
		this.db.transaction(function (tx) {
			assignments.forEach((empire, territory) => tx.update(territories).set({ empireId: empire }).where(eq(territories.id, territory)).run());
			tx.update(territories).set({ empireId: null }).where(notInArray(territories.id, Array.from(assignments.keys())));
		});
		this.broadcast("board", await this.boardState());
	}

	async on_empire_claim(ws: WebSocket, { message: empireId }: NumberPayload) {
		await this.db.insert(empireMembers).values({ empireId, playerId: this.getUUID(ws) }).catch(() => { });
		await this.db.update(empires)
			.set({ ownerId: this.getUUID(ws) })
			.where(and(eq(empires.id, empireId), isNull(empires.ownerId)));
		this.broadcast("empires", await this.empires());
	}

	async on_empire_transfer(ws: WebSocket, { empire, owner }: EmpireTransferPayload) {
		await this.db.update(empires)
			.set({ ownerId: owner })
			.where(this.roomEditCondition(empire, this.getUUID(ws)));
		this.broadcast("empires", await this.empires());
	}

	async on_empire_info(ws: WebSocket, { empire, name, color }: EmpireInfoPayload) {
		await this.db.update(empires)
			.set({ name, color })
			.where(this.roomEditCondition(empire, this.getUUID(ws)));
		this.broadcast("empires", await this.empires());
		this.broadcast("board", await this.boardState());
	}

	async on_empire_join(ws: WebSocket, { message: empireId }: NumberPayload) {
		await this.db.insert(empireMembers).values({ empireId, playerId: this.getUUID(ws) });
		this.broadcast("empires", await this.empires());
	}

	async on_empire_leave(ws: WebSocket, { message: empireId }: NumberPayload) {
		let playerId = this.getUUID(ws);
		await this.db.update(empires).set({ ownerId: null }).where(and(eq(empires.id, empireId), eq(empires.ownerId, playerId)));
		await this.db.delete(empireMembers).where(and(eq(empireMembers.empireId, empireId), eq(empireMembers.playerId, playerId)));
		this.broadcast("empires", await this.empires());
	}

	async on_empire_create(ws: WebSocket, { message: name }: StringPayload) {
		let uuid = this.getUUID(ws);
		let [empire] = await this.db.insert(empires).values({
			name, ownerId: uuid
		}).returning({ id: empires.id });
		await this.db.insert(empireMembers).values({
			playerId: uuid,
			empireId: empire.id
		});
		this.broadcast("empires", await this.empires());
	}

	async on_empire_delete(ws: WebSocket, { message: empire }: NumberPayload) {
		await this.db.delete(empires).where(this.roomEditCondition(empire, this.getUUID(ws)));
		this.broadcast("empires", await this.empires());
		this.broadcast("board", await this.boardState());
	}

	async on_map_set(ws: WebSocket, map: Map) {
		if (this.getUUID(ws) != this.info.ownerId) return;
		
		let territoryRows = map.territories.map(t => ({
			id: t.id,
			name: t.name,
			path: t.path,
			population: t.population,
			maxPopulation: t.population
		}));
		
		let edgeRows = map.edges.map(e => ({
			fromId: e.from,
			toId: e.to,
			length: e.length
		}));

		this.db.transaction((tx) => {
			tx.delete(territories).run();
			this.insertInChunks(tx, territories, territoryRows);
			this.insertInChunks(tx, territoryEdges, edgeRows);
		});
		
		this.broadcast("map", await this.gameMap());
	}

	on_ping(ws: WebSocket) {
		this.send(ws, "pong");
	}
	
	on_echo(ws: WebSocket, { message }: StringPayload) {
		this.send(ws, "message", { message: `Echo (${this.getUUID(ws)}): ${message}` });
	}

	async refreshRoom() {
		let updated = await this.d1.query.rooms.findFirst({ where: { id: this.info.id }, with: { members: true } });
		if (!updated) return await this.destroy();
		this.info = updated;
		
		let members = updated.members.map(m => m.id);
		let existingPlayers = await this.db.select({ id: players.id }).from(players);
		let existingIds = new Set(existingPlayers.map(p => p.id));
		let newPlayers = members.filter(id => !existingIds.has(id)).map(id => ({ id }));
		
		this.db.transaction(tx => {
			tx.delete(players).where(notInArray(players.id, members)).run();
			this.insertInChunks(tx, players, newPlayers);
		});

		for (let ws of this.ctx.getWebSockets()) {
			let uuid = this.getUUID(ws);
			if (!updated.members.some(m => m.id == uuid)) {
				this.send(ws, "leave");
				ws.close(1000, "Removed from room");
				continue;
			}
			this.send(ws, "info", updated);
		}
	}
	
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		this.dev = env.ENVIRONMENT as string == "development";
		this.ctx.blockConcurrencyWhile(async () => {
			this.d1 = getDB(env.d1);
			this.info = (await this.d1.query.rooms.findFirst({ where: { id: ctx.id.name }, with: { members: true } }))!;
			migrate(this.db, migrations);
			this.refreshRoom();
		});
	}

	async alarm() {
		const now = Date.now();
		console.log("alarm ran");
		this.ctx.storage.setAlarm(now + 10000);
	}

	async fetch(request: Request) {
		if (request.headers.get("Upgrade") != "websocket") return new Response("Expected upgrade to websocket", { status: 426 });
		let userId = request.headers.get("x-user-id");
		if (this.dev) userId = new URL(request.url).searchParams.get("userId");
		if (!userId) return new Response("unauthenticated", { status: 401 });
		if (!this.info.members.some(m => m.id == userId)) return new Response("user not in room", { status: 401 });
		const { 0: client, 1: server } = new WebSocketPair();
		this.ctx.acceptWebSocket(server, [userId]);
		this.send(server, "map", await this.gameMap());
		this.send(server, "empires", await this.empires());
		this.send(server, "board", await this.boardState());
		return new Response(null, { status: 101, webSocket: client });
	}

	webSocketMessage(ws: WebSocket, msg: string) {
		let [uuid] = this.ctx.getTags(ws);
		if (!uuid) return;
		let message: ClientMessage = JSON.parse(msg);
		let handler = this[`on_${message.event}`];
		if (typeof handler != "function") return;
		try {
			handler.call(this, ws, message.payload as any);
		} catch(e: any) {
			this.send(ws, "message", { message: `Error: ${e}` });
		}
	}

	webSocketClose(ws: WebSocket, code: number, reason: string) {
		console.log(`${this.getUUID(ws)} left with code ${code}: ${reason}`);
	}

	private async gameMap(): Promise<MapTerritory[]> {
		return (await this.db.query.territories.findMany({
			columns: {
				id: true,
				name: true,
				maxPopulation: true,
				path: true,
			},
			with: {
				neighbors: {
					columns: {
						fromId: false
					}
				}
			}
		})).map(({ maxPopulation: population, neighbors, ...rest }) => ({
			neighbors: neighbors.map(({ length, toId }) => ({ length, id: toId })),
			population, ...rest
		}));
	}

	private async empires(): Promise<Empire[]> {
		return (await this.db.query.empires.findMany({
			with: {
				members: true
			}
		})).map(({ members, ...empire }) => ({ members: members.map(m => m.id), ...empire }));
	}

	private async boardState() {
		return await this.db.query.territories.findMany({
			columns: {
				path: false
			},
			with: {
				empire: true
			}
		});
	}

	private getUUID(ws: WebSocket) {
		let [uuid] = this.ctx.getTags(ws);
		if (!uuid) throw new Error("No UUID");
		return uuid;
	}

	private roomEditCondition(empire: number, uuid: string) {
		if (uuid == this.info.ownerId) return eq(empires.id, empire);
		return and(eq(empires.id, empire), eq(empires.ownerId, uuid))
	}

	private send<E extends keyof ServerPayloads>(
		ws: WebSocket,
		event: E,
		...[payload]: ServerPayloads[E] extends void ? [payload?: undefined] : [payload: ServerPayloads[E]]
	) {
		ws.send(JSON.stringify({ event, payload }));
	}

	private broadcast<E extends keyof ServerPayloads>(
		event: E,
		...[payload]: ServerPayloads[E] extends void ? [payload?: undefined] : [payload: ServerPayloads[E]]
	) {
		this.ctx.getWebSockets().forEach(ws => this.send(ws, event, payload as any));
	}
	
	private async insertInChunks<T extends SQLiteTable>(tx: Parameters<Parameters<typeof this.db.transaction>[0]>[0], table: T, rows: SQLiteInsertValue<T>[], chunkSize: number = 10) {
		for (let i = 0; i < rows.length; i += chunkSize) {
			tx.insert(table).values(rows.slice(i, i + chunkSize)).run();
		}
	}

	private async destroy() {
		this.broadcast("leave");
		await this.ctx.storage.deleteAlarm();
		this.ctx.getWebSockets().forEach(ws => ws.close(1000, "room deleted"));
		await this.ctx.storage.deleteAll();
	}
}
