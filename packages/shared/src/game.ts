export interface MapTerritory {
	id: string;
	name: string;
	path: string;
	neighbors: { id: string, length: number }[];
	population: number;
}