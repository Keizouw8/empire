export interface MapTerritory {
	id: string;
	name: string;
	path: string;
	neighbors: { id: string, length: number }[];
	population: number;
};

export interface GameTerritory {
    id: string;
    name: string;
    empireId: number | null;
    population: number;
    maxPopulation: number;
    empire: {
        id: number;
        name: string;
        ownerId: string | null;
        color: string;
    } | null;
};

export interface Empire {
	id: number;
	name: string;
	ownerId: string | null;
	color: string;
	members: string[];
};