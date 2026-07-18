import { Rng } from "./rng";
import { countryName, REGIONS } from "./names";
import { generateClub, type Club } from "./club";
import { resetPlayerIds } from "./player";
import { CLUBS_PER_LEAGUE, type League } from "./league";

export interface World {
  seed: string;
  country: string;
  leagues: League[];
}

const LEAGUE_NAMES = ["Premier Division", "Second Division"];

/** Average player quality per division; clubs within a division vary around it. */
const DIVISION_QUALITY = [65, 50];

/**
 * Build the entire game world deterministically from a seed string.
 * Same seed → identical world, including every player.
 */
export function generateWorld(seed: string): World {
  resetPlayerIds();
  const rng = new Rng(seed);
  const country = countryName(rng);

  let clubId = 1;
  const leagues: League[] = LEAGUE_NAMES.map((name, i) => {
    const division = i + 1;
    const baseQuality = DIVISION_QUALITY[i]!;
    const clubs: Club[] = [];
    for (let c = 0; c < CLUBS_PER_LEAGUE; c++) {
      clubs.push(
        generateClub(rng, {
          id: clubId++,
          quality: rng.gauss(baseQuality, 4, 25, 90),
          division,
          homeRegion: rng.pick(REGIONS),
        }),
      );
    }
    return { division, name, clubs };
  });

  // Duplicate club names would be confusing; regenerate is overkill for now,
  // just disambiguate with the city's league position.
  const seen = new Map<string, number>();
  for (const league of leagues) {
    for (const club of league.clubs) {
      const n = (seen.get(club.name) ?? 0) + 1;
      seen.set(club.name, n);
      if (n > 1) club.name = `${club.name} ${"I".repeat(n)}`;
    }
  }

  return { seed, country, leagues };
}
