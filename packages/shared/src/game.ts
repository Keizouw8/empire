export interface MapTerritory {
	id: string;
	name: string;
	path: string;
	neighbors: { id: string, length: number }[];
	population: number;
}

export interface Empire {
	id: number;
	name: string;
	ownerId: string | null;
	color: string;
	members: string[];
};