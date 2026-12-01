export interface MapTerritory {
	id: string;
	name: string;
	path: string;
	neighbors: string[];
	population: number;
	properties?: Record<string, any> | null;
}