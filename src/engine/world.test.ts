import { describe, expect, it } from "vitest";
import { generateWorld } from "./world";
import { CLUBS_PER_LEAGUE } from "./league";
import { ATTRIBUTE_KEYS, overall } from "./player";
import { squadStrength } from "./club";

describe("generateWorld", () => {
  const world = generateWorld("test-seed");

  it("is deterministic: same seed gives an identical world", () => {
    const again = generateWorld("test-seed");
    expect(again).toEqual(world);
  });

  it("different seeds give different worlds", () => {
    const other = generateWorld("other-seed");
    expect(other.leagues[0]!.clubs[0]!.name).not.toBe(
      world.leagues[0]!.clubs[0]!.name,
    );
  });

  it("has two divisions of the expected size", () => {
    expect(world.leagues).toHaveLength(2);
    for (const league of world.leagues) {
      expect(league.clubs).toHaveLength(CLUBS_PER_LEAGUE);
    }
  });

  it("gives every club a full squad with a sensible position mix", () => {
    for (const league of world.leagues) {
      for (const club of league.clubs) {
        expect(club.squad).toHaveLength(22);
        const count = (pos: string) =>
          club.squad.filter((p) => p.position === pos).length;
        expect(count("GK")).toBe(3);
        expect(count("DF")).toBe(7);
        expect(count("MF")).toBe(7);
        expect(count("FW")).toBe(5);
      }
    }
  });

  it("keeps all attributes and ages in valid ranges", () => {
    for (const league of world.leagues) {
      for (const club of league.clubs) {
        for (const player of club.squad) {
          expect(player.age).toBeGreaterThanOrEqual(17);
          expect(player.age).toBeLessThanOrEqual(35);
          expect(player.potential).toBeLessThanOrEqual(99);
          for (const key of ATTRIBUTE_KEYS) {
            expect(player.attributes[key]).toBeGreaterThanOrEqual(1);
            expect(player.attributes[key]).toBeLessThanOrEqual(99);
          }
        }
      }
    }
  });

  it("makes the top division clearly stronger than the second", () => {
    const avg = (division: number) => {
      const clubs = world.leagues[division - 1]!.clubs;
      return clubs.reduce((sum, c) => sum + squadStrength(c), 0) / clubs.length;
    };
    expect(avg(1)).toBeGreaterThan(avg(2) + 5);
  });

  it("gives goalkeepers the best goalkeeping in every squad", () => {
    for (const league of world.leagues) {
      for (const club of league.clubs) {
        const best = [...club.squad].sort(
          (a, b) => b.attributes.goalkeeping - a.attributes.goalkeeping,
        )[0]!;
        expect(best.position).toBe("GK");
      }
    }
  });

  it("has unique club names and player ids", () => {
    const names = world.leagues.flatMap((l) => l.clubs.map((c) => c.name));
    expect(new Set(names).size).toBe(names.length);
    const ids = world.leagues.flatMap((l) =>
      l.clubs.flatMap((c) => c.squad.map((p) => p.id)),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("produces plausible overall ratings", () => {
    const ratings = world.leagues.flatMap((l) =>
      l.clubs.flatMap((c) => c.squad.map(overall)),
    );
    const mean = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    expect(mean).toBeGreaterThan(40);
    expect(mean).toBeLessThan(75);
  });
});
