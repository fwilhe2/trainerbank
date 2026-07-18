import { Rng } from "./rng";
import type { World } from "./world";
import { squadStrength, type Club } from "./club";
import { generateFixtures, fixturesForRound, roundsInSeason, type Fixture } from "./fixtures";
import { simulateInstant } from "./match/instant";
import { computeTable, type MatchResult, type TableRow } from "./table";

export const PROMOTION_SPOTS = 3;

export interface SeasonRecord {
  season: number;
  champion: string;
  promoted: string[];
  relegated: string[];
}

/** Per-league state for the running season. */
export interface LeagueSeason {
  fixtures: Fixture[];
  results: MatchResult[];
}

export interface GameState {
  world: World;
  season: number;
  /** Next round to be played, 1-based. */
  round: number;
  leagues: LeagueSeason[];
  history: SeasonRecord[];
  /** Club the user manages; null = pure spectator. */
  managedClubId: number | null;
}

/**
 * All randomness is drawn from generators derived from (world seed, season,
 * round), so game state is plain serializable data — no RNG state to persist.
 */
function roundRng(state: GameState, purpose: string): Rng {
  return new Rng(`${state.world.seed}:s${state.season}:${purpose}`);
}

export function newGame(world: World): GameState {
  const state: GameState = {
    world,
    season: 1,
    round: 1,
    leagues: [],
    history: [],
    managedClubId: null,
  };
  startSeason(state);
  return state;
}

function startSeason(state: GameState): void {
  state.round = 1;
  state.leagues = state.world.leagues.map((league) => ({
    fixtures: generateFixtures(
      roundRng(state, `fixtures:d${league.division}`),
      league.clubs.map((c) => c.id),
    ),
    results: [],
  }));
}

export function totalRounds(state: GameState): number {
  return roundsInSeason(state.world.leagues[0]!.clubs.length);
}

export function seasonFinished(state: GameState): boolean {
  return state.round > totalRounds(state);
}

function clubById(state: GameState, id: number): Club {
  for (const league of state.world.leagues) {
    const club = league.clubs.find((c) => c.id === id);
    if (club) return club;
  }
  throw new Error(`unknown club id ${id}`);
}

/**
 * Simulate the next matchday in every league. No-op once the season is over.
 * If `managedResult` is given (from the interactive match), it is recorded
 * for its fixture instead of simulating that game.
 */
export function playRound(state: GameState, managedResult?: MatchResult): void {
  if (seasonFinished(state)) return;
  const rng = roundRng(state, `r${state.round}`);
  for (const leagueSeason of state.leagues) {
    for (const fixture of fixturesForRound(leagueSeason.fixtures, state.round)) {
      if (
        managedResult &&
        fixture.homeId === managedResult.homeId &&
        fixture.awayId === managedResult.awayId
      ) {
        leagueSeason.results.push(managedResult);
        continue;
      }
      const score = simulateInstant(
        rng,
        squadStrength(clubById(state, fixture.homeId)),
        squadStrength(clubById(state, fixture.awayId)),
      );
      leagueSeason.results.push({ ...fixture, ...score });
    }
  }
  state.round++;
}

/** The managed club's fixture on the current matchday, if any. */
export function nextManagedFixture(
  state: GameState,
): { leagueIndex: number; fixture: Fixture } | null {
  if (state.managedClubId == null || seasonFinished(state)) return null;
  for (let i = 0; i < state.leagues.length; i++) {
    const fixture = fixturesForRound(state.leagues[i]!.fixtures, state.round).find(
      (f) => f.homeId === state.managedClubId || f.awayId === state.managedClubId,
    );
    if (fixture) return { leagueIndex: i, fixture };
  }
  return null;
}

/** Independent rng stream for the interactive match of the current round. */
export function managedMatchRng(state: GameState): Rng {
  return roundRng(state, `r${state.round}:live`);
}

export { clubById };

/** Play every remaining matchday; the season then waits to be concluded. */
export function playRestOfSeason(state: GameState): void {
  while (!seasonFinished(state)) {
    playRound(state);
  }
}

export function leagueTable(state: GameState, leagueIndex: number): TableRow[] {
  return computeTable(
    state.world.leagues[leagueIndex]!.clubs.map((c) => c.id),
    state.leagues[leagueIndex]!.results,
  );
}

export function resultsForRound(
  state: GameState,
  leagueIndex: number,
  round: number,
): MatchResult[] {
  return state.leagues[leagueIndex]!.results.filter((r) => r.round === round);
}

/**
 * Record the champion, swap promoted/relegated clubs, set up the next season.
 * Explicit rather than automatic so the UI can keep showing the final tables.
 */
export function advanceToNextSeason(state: GameState): void {
  if (!seasonFinished(state)) return;
  const topTable = leagueTable(state, 0);
  const champion = clubById(state, topTable[0]!.clubId);

  let promoted: string[] = [];
  let relegated: string[] = [];

  if (state.world.leagues.length > 1) {
    const top = state.world.leagues[0]!;
    const second = state.world.leagues[1]!;
    const secondTable = leagueTable(state, 1);

    const goingDown = topTable
      .slice(-PROMOTION_SPOTS)
      .map((row) => clubById(state, row.clubId));
    const goingUp = secondTable
      .slice(0, PROMOTION_SPOTS)
      .map((row) => clubById(state, row.clubId));

    relegated = goingDown.map((c) => c.name);
    promoted = goingUp.map((c) => c.name);

    top.clubs = top.clubs.filter((c) => !goingDown.includes(c)).concat(goingUp);
    second.clubs = second.clubs.filter((c) => !goingUp.includes(c)).concat(goingDown);
  }

  state.history.push({
    season: state.season,
    champion: champion.name,
    promoted,
    relegated,
  });

  state.season++;
  startSeason(state);
}
