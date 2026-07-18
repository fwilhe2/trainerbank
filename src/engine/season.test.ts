import { describe, expect, it } from "vitest";
import { generateWorld } from "./world";
import {
  advanceToNextSeason,
  leagueTable,
  newGame,
  nextManagedFixture,
  playRestOfSeason,
  playRound,
  seasonFinished,
  PROMOTION_SPOTS,
} from "./season";
import { computeTable, goalDifference } from "./table";
import { squadStrength } from "./club";

describe("computeTable", () => {
  it("scores points and sorts correctly", () => {
    const table = computeTable(
      [1, 2, 3],
      [
        { round: 1, homeId: 1, awayId: 2, homeGoals: 2, awayGoals: 0 },
        { round: 1, homeId: 3, awayId: 1, homeGoals: 1, awayGoals: 1 },
        { round: 2, homeId: 2, awayId: 3, homeGoals: 0, awayGoals: 3 },
      ],
    );
    // Club 1: W+D = 4pts, GD +2. Club 3: W+D = 4pts, GD +2 but fewer goals... equal GF?
    // Club 1: GF 3 GA 1. Club 3: GF 4 GA 1 → club 3 first on goals for? No: GD 3 vs 2.
    expect(table.map((r) => r.clubId)).toEqual([3, 1, 2]);
    expect(table[0]!.points).toBe(4);
    expect(goalDifference(table[0]!)).toBe(3);
    expect(table[2]!.points).toBe(0);
  });
});

describe("season loop", () => {
  it("plays a full season with consistent totals", () => {
    const state = newGame(generateWorld("season-test"));
    playRestOfSeason(state);

    expect(seasonFinished(state)).toBe(true);
    expect(state.season).toBe(1); // waits for explicit advance
    const table = leagueTable(state, 0);
    for (const row of table) expect(row.played).toBe(34);
    const totalFor = table.reduce((s, r) => s + r.goalsFor, 0);
    const totalAgainst = table.reduce((s, r) => s + r.goalsAgainst, 0);
    expect(totalFor).toBe(totalAgainst);

    advanceToNextSeason(state);
    expect(state.season).toBe(2);
    expect(state.history).toHaveLength(1);
    expect(seasonFinished(state)).toBe(false);
  });

  it("is deterministic for the same seed", () => {
    const a = newGame(generateWorld("det"));
    const b = newGame(generateWorld("det"));
    for (const state of [a, b]) {
      playRestOfSeason(state);
      advanceToNextSeason(state);
    }
    expect(a.history).toEqual(b.history);
  });

  it("promotes and relegates the right number of clubs", () => {
    const world = generateWorld("promo");
    const before = {
      top: world.leagues[0]!.clubs.map((c) => c.id),
      second: world.leagues[1]!.clubs.map((c) => c.id),
    };
    const state = newGame(world);
    playRestOfSeason(state);
    advanceToNextSeason(state);

    const record = state.history[0]!;
    expect(record.promoted).toHaveLength(PROMOTION_SPOTS);
    expect(record.relegated).toHaveLength(PROMOTION_SPOTS);

    const after = {
      top: world.leagues[0]!.clubs.map((c) => c.id),
      second: world.leagues[1]!.clubs.map((c) => c.id),
    };
    expect(after.top).toHaveLength(18);
    expect(after.second).toHaveLength(18);
    const movedUp = after.top.filter((id) => !before.top.includes(id));
    const movedDown = after.second.filter((id) => !before.second.includes(id));
    expect(movedUp).toHaveLength(PROMOTION_SPOTS);
    expect(movedDown).toHaveLength(PROMOTION_SPOTS);
  });

  it("lets stronger squads finish higher on average", () => {
    // Across several seeds, the champion should be well above league average.
    let championEdge = 0;
    const seeds = ["a", "b", "c", "d", "e"];
    for (const seed of seeds) {
      const world = generateWorld(seed);
      const strengths = new Map(
        world.leagues[0]!.clubs.map((c) => [c.name, squadStrength(c)]),
      );
      const avg =
        [...strengths.values()].reduce((x, y) => x + y, 0) / strengths.size;
      const state = newGame(world);
      playRestOfSeason(state);
      advanceToNextSeason(state);
      championEdge += (strengths.get(state.history[0]!.champion) ?? avg) - avg;
    }
    expect(championEdge / seeds.length).toBeGreaterThan(2);
  });

  it("uses the interactive result for the managed fixture", () => {
    const state = newGame(generateWorld("managed"));
    state.managedClubId = state.world.leagues[0]!.clubs[0]!.id;

    const managed = nextManagedFixture(state);
    expect(managed).not.toBeNull();
    const { leagueIndex, fixture } = managed!;

    playRound(state, {
      ...fixture,
      homeGoals: 7,
      awayGoals: 7, // scoreline no simulation would produce
    });

    const recorded = state.leagues[leagueIndex]!.results.find(
      (r) => r.homeId === fixture.homeId && r.awayId === fixture.awayId,
    );
    expect(recorded).toMatchObject({ homeGoals: 7, awayGoals: 7 });
    // The rest of the round was still simulated.
    const roundResults = state.leagues[leagueIndex]!.results.filter(
      (r) => r.round === fixture.round,
    );
    expect(roundResults).toHaveLength(9);
    expect(state.round).toBe(2);
  });

  it("reports no managed fixture for spectators", () => {
    const state = newGame(generateWorld("spectator"));
    expect(nextManagedFixture(state)).toBeNull();
  });

  it("survives many seasons without corrupting state", () => {
    const state = newGame(generateWorld("longevity"));
    for (let s = 0; s < 10; s++) {
      playRestOfSeason(state);
      advanceToNextSeason(state);
    }
    expect(state.season).toBe(11);
    expect(state.history).toHaveLength(10);
    for (const league of state.world.leagues) {
      expect(league.clubs).toHaveLength(18);
    }
  });
});
