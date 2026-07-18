import type { Rng } from "./rng";
import { playerName, type Region } from "./names";

export type Position = "GK" | "DF" | "MF" | "FW";

export const POSITIONS: readonly Position[] = ["GK", "DF", "MF", "FW"];

/** All attributes are 1–99. */
export interface Attributes {
  goalkeeping: number;
  tackling: number;
  positioning: number;
  passing: number;
  dribbling: number;
  finishing: number;
  pace: number;
  stamina: number;
}

export const ATTRIBUTE_KEYS = [
  "goalkeeping", "tackling", "positioning", "passing",
  "dribbling", "finishing", "pace", "stamina",
] as const satisfies readonly (keyof Attributes)[];

export interface Player {
  id: number;
  firstName: string;
  lastName: string;
  region: Region;
  position: Position;
  age: number;
  attributes: Attributes;
  /** Hidden ceiling (1–99) the player can develop toward. */
  potential: number;
  /** Volatile state, 1–99. */
  form: number;
  morale: number;
  fitness: number;
}

/** How much each attribute matters per position, for the overall rating. */
const POSITION_WEIGHTS: Record<Position, Partial<Record<keyof Attributes, number>>> = {
  GK: { goalkeeping: 5, positioning: 2, passing: 1 },
  DF: { tackling: 4, positioning: 3, pace: 2, passing: 1, stamina: 1 },
  MF: { passing: 4, dribbling: 2, positioning: 2, stamina: 2, tackling: 1 },
  FW: { finishing: 4, dribbling: 2, pace: 2, positioning: 2, passing: 1 },
};

/** Which attributes a position is naturally strong in (used at generation). */
const CORE_ATTRIBUTES: Record<Position, readonly (keyof Attributes)[]> = {
  GK: ["goalkeeping", "positioning"],
  DF: ["tackling", "positioning", "pace"],
  MF: ["passing", "dribbling", "stamina"],
  FW: ["finishing", "dribbling", "pace"],
};

export function overall(player: Player): number {
  const weights = POSITION_WEIGHTS[player.position];
  let sum = 0;
  let totalWeight = 0;
  for (const [key, weight] of Object.entries(weights) as [keyof Attributes, number][]) {
    sum += player.attributes[key] * weight;
    totalWeight += weight;
  }
  return Math.round(sum / totalWeight);
}

export function fullName(player: Player): string {
  return `${player.firstName} ${player.lastName}`;
}

let nextPlayerId = 1;

/** Reset id counter — world generation calls this so worlds are reproducible. */
export function resetPlayerIds(): void {
  nextPlayerId = 1;
}

export interface GeneratePlayerOptions {
  position: Position;
  region: Region;
  /** Average quality of core attributes, roughly the club's tier (1–99). */
  quality: number;
}

export function generatePlayer(rng: Rng, opts: GeneratePlayerOptions): Player {
  const name = playerName(rng, opts.region);
  const age = Math.round(rng.gauss(25, 4, 17, 35));
  const core = CORE_ATTRIBUTES[opts.position];

  const attributes = {} as Attributes;
  for (const key of ATTRIBUTE_KEYS) {
    let mean: number;
    if (key === "goalkeeping" && opts.position !== "GK") {
      mean = 10; // outfielders are hopeless in goal
    } else if (core.includes(key)) {
      mean = opts.quality;
    } else {
      mean = opts.quality - 15;
    }
    attributes[key] = Math.round(rng.gauss(mean, 8, 1, 99));
  }

  const currentBest = Math.max(...core.map((k) => attributes[k]));
  // Younger players have more headroom left.
  const headroom = Math.max(0, rng.gauss((28 - age) * 1.5, 5, 0, 30));
  const potential = Math.round(Math.min(99, currentBest + headroom));

  return {
    id: nextPlayerId++,
    firstName: name.first,
    lastName: name.last,
    region: opts.region,
    position: opts.position,
    age,
    attributes,
    potential,
    form: rng.int(40, 60),
    morale: rng.int(50, 80),
    fitness: rng.int(85, 99),
  };
}
