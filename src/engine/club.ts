import type { Rng } from "./rng";
import { cityName, clubName, REGIONS, type Region } from "./names";
import { generatePlayer, overall, type Player, type Position } from "./player";

export interface ClubColors {
  primary: string;
  secondary: string;
}

export interface Club {
  id: number;
  name: string;
  city: string;
  region: Region;
  colors: ClubColors;
  stadiumCapacity: number;
  /** Bank balance in whole currency units. */
  balance: number;
  squad: Player[];
}

const KIT_COLORS = [
  "#c62828", "#1565c0", "#2e7d32", "#f9a825", "#6a1b9a", "#ef6c00",
  "#00838f", "#283593", "#4e342e", "#37474f", "#ad1457", "#00695c",
];

/** Typical squad shape: 3 GK, 7 DF, 7 MF, 5 FW = 22 players. */
const SQUAD_TEMPLATE: readonly { position: Position; count: number }[] = [
  { position: "GK", count: 3 },
  { position: "DF", count: 7 },
  { position: "MF", count: 7 },
  { position: "FW", count: 5 },
];

export interface GenerateClubOptions {
  id: number;
  /** Average core-attribute quality of generated players (1–99). */
  quality: number;
  /** Scales stadium size and budget, 1 = top flight. */
  division: number;
  homeRegion: Region;
}

export function generateClub(rng: Rng, opts: GenerateClubOptions): Club {
  const city = cityName(rng);
  const name = clubName(rng, city);

  const primary = rng.pick(KIT_COLORS);
  let secondary = rng.pick(KIT_COLORS);
  if (secondary === primary) secondary = "#ffffff";

  const capacityBase = opts.division === 1 ? 30000 : 12000;
  const stadiumCapacity =
    Math.round(rng.gauss(capacityBase, capacityBase / 4, 5000, 80000) / 500) * 500;

  const balance = Math.round(rng.gauss(1, 0.4, 0.3, 3) * stadiumCapacity * 100);

  const squad: Player[] = [];
  for (const { position, count } of SQUAD_TEMPLATE) {
    for (let i = 0; i < count; i++) {
      // Most players come from the club's home region, some from elsewhere.
      const region = rng.chance(0.7) ? opts.homeRegion : rng.pick(REGIONS);
      const quality = rng.gauss(opts.quality, 5, 20, 95);
      squad.push(generatePlayer(rng, { position, region, quality }));
    }
  }

  return {
    id: opts.id,
    name,
    city,
    region: opts.homeRegion,
    colors: { primary, secondary },
    stadiumCapacity,
    balance,
    squad,
  };
}

export function squadStrength(club: Club): number {
  const ratings = club.squad.map(overall).sort((a, b) => b - a);
  const bestEleven = ratings.slice(0, 11);
  return Math.round(bestEleven.reduce((a, b) => a + b, 0) / bestEleven.length);
}
