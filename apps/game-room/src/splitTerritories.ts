interface Territory {
	id: string;
	population: number;
	neighbors: string[];
}

export default function splitTerritories(empires: number[], territories: Territory[]) {
	if (!empires.length) throw Error("no empires");
	if (!territories.length) throw Error("no territories");
	if (empires.length > territories.length) throw Error("more empires than territories");

	let territoryMap = new Map<string, Territory>(territories.map(t => [t.id, t]));
	let seeds = pickSeeds(empires, territories, territoryMap);

	console.log(empires, seeds);
	
	let assignments = new Map(seeds.entries().map(([empire, seed]) => [seed.id, empire]));
	let populations = new Map(seeds.entries().map(([empire, seed]) => [empire, seed.population]));
	let frontiers = new Map(seeds.entries().map(([empire, seed]) => [empire, new Set(seed.neighbors.filter(t => !assignments.has(t)))]));

	let activeEmpires = new Set<number>(empires);
	while (activeEmpires.size) {
		let empire = Array.from(activeEmpires).toSorted((e1, e2) => populations.get(e1)! - populations.get(e2)!)[0];
		let frontier = frontiers.get(empire)!;
		
		for (let territory of frontier) {
			if (assignments.has(territory)) frontier.delete(territory);
		}
		if (!frontier.size) {
			activeEmpires.delete(empire);
			continue
		}

		let chosen = territoryMap.get(choose(frontier))!;
		chosen.neighbors.forEach(n => frontier.add(n)); 
		frontier.delete(chosen.id);
		assignments.set(chosen.id, empire);
		populations.set(empire, populations.get(empire)! + chosen.population);
	}
	
	return assignments;
}

function pickSeeds(empires: number[], territories: Territory[], territoryMap: Map<string, Territory>) {
	let seeds = new Map<number, Territory>();
	seeds.set(empires[0], choose(territories));
	for (let i = 1; i < Math.min(empires.length, territories.length); i++) {
		let dist = new Map<string, number>();
		let queue: string[] = [];
		
		for (let [_, s] of seeds) {
			dist.set(s.id, 0);
			queue.push(s.id);
		}

		let head = 0;
		while (head < queue.length) {
			let curr = queue[head++];
			for (let neighbor of territoryMap.get(curr)!.neighbors) {
				if (dist.has(neighbor)) continue;
				dist.set(neighbor, dist.get(curr)! + 1);
				queue.push(neighbor);
			}
		}

		let candidates = territories.filter(t => !Array.from(seeds.values()).includes(t)).sort((t1, t2) => (dist.get(t2.id) ?? Infinity) - (dist.get(t1.id) ?? Infinity));
		seeds.set(empires[i], choose(candidates, Math.ceil(candidates.length * 0.15)));
	}
	return seeds;
}

function choose<T>(values: T[] | Set<T>, N = Infinity): T {
	if (values instanceof Set) values = Array.from(values);
	return values[Math.floor(Math.random() * Math.min(N, values.length))];
}