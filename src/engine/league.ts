import type { Club } from "./club";

/**
 * A single division. Fixtures, tables, promotion/relegation arrive in Phase 1;
 * for now a league is its clubs and identity.
 */
export interface League {
  /** 1 = top flight. */
  division: number;
  name: string;
  clubs: Club[];
}

export const CLUBS_PER_LEAGUE = 18;
