import { describe, expect, it } from "vitest";
import { Rng } from "./rng";
import { generateFixtures, roundsInSeason } from "./fixtures";

describe("generateFixtures", () => {
  const clubIds = Array.from({ length: 18 }, (_, i) => i + 1);
  const fixtures = generateFixtures(new Rng("fixtures"), clubIds);

  it("schedules the right number of rounds and matches", () => {
    expect(roundsInSeason(18)).toBe(34);
    expect(fixtures).toHaveLength((18 * 34) / 2);
    const rounds = new Set(fixtures.map((f) => f.round));
    expect(rounds.size).toBe(34);
  });

  it("has every club playing exactly once per round", () => {
    for (let round = 1; round <= 34; round++) {
      const playing = fixtures
        .filter((f) => f.round === round)
        .flatMap((f) => [f.homeId, f.awayId]);
      expect(playing.slice().sort((a, b) => a - b)).toEqual(clubIds);
    }
  });

  it("pairs every two clubs exactly twice, once at each venue", () => {
    for (const a of clubIds) {
      for (const b of clubIds) {
        if (a === b) continue;
        const atA = fixtures.filter((f) => f.homeId === a && f.awayId === b);
        expect(atA).toHaveLength(1);
      }
    }
  });

  it("gives every club 17 home and 17 away games", () => {
    for (const id of clubIds) {
      expect(fixtures.filter((f) => f.homeId === id)).toHaveLength(17);
      expect(fixtures.filter((f) => f.awayId === id)).toHaveLength(17);
    }
  });

  it("mirrors the second half of the season", () => {
    for (const fixture of fixtures.filter((f) => f.round <= 17)) {
      const mirror = fixtures.find(
        (f) => f.homeId === fixture.awayId && f.awayId === fixture.homeId,
      );
      expect(mirror?.round).toBe(fixture.round + 17);
    }
  });

  it("depends on the rng seed", () => {
    const other = generateFixtures(new Rng("other"), clubIds);
    expect(other).not.toEqual(fixtures);
  });

  it("rejects odd club counts", () => {
    expect(() => generateFixtures(new Rng("x"), [1, 2, 3])).toThrow();
  });
});
