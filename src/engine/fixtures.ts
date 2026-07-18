import type { Rng } from "./rng";

export interface Fixture {
  /** 1-based matchday. */
  round: number;
  homeId: number;
  awayId: number;
}

/**
 * Double round-robin via the circle method: n-1 rounds where everyone plays
 * once, then the same rounds mirrored with home/away swapped. Every club
 * ends up with exactly one home and one away game against every other club.
 */
export function generateFixtures(rng: Rng, clubIds: readonly number[]): Fixture[] {
  if (clubIds.length % 2 !== 0) {
    throw new Error("fixture generation needs an even number of clubs");
  }
  const order = rng.shuffle(clubIds);
  const n = order.length;
  const roundsPerHalf = n - 1;
  const fixtures: Fixture[] = [];

  // One club stays fixed, the rest rotate around it.
  const fixed = order[0]!;
  let rest = order.slice(1);

  for (let r = 0; r < roundsPerHalf; r++) {
    const round = r + 1;
    // Alternate the fixed club's venue so its games aren't all at home.
    const pivotPair: [number, number] =
      r % 2 === 0 ? [fixed, rest[0]!] : [rest[0]!, fixed];
    const pairs: [number, number][] = [pivotPair];
    for (let i = 1; i < n / 2; i++) {
      const a = rest[i]!;
      const b = rest[rest.length - i]!;
      // Alternate within the rotation too, for a balanced venue sequence.
      pairs.push(i % 2 === 0 ? [a, b] : [b, a]);
    }
    for (const [homeId, awayId] of pairs) {
      fixtures.push({ round, homeId, awayId });
      fixtures.push({ round: round + roundsPerHalf, homeId: awayId, awayId: homeId });
    }
    rest = [rest[rest.length - 1]!, ...rest.slice(0, -1)];
  }

  return fixtures.sort((a, b) => a.round - b.round);
}

export function roundsInSeason(clubCount: number): number {
  return (clubCount - 1) * 2;
}

export function fixturesForRound(fixtures: readonly Fixture[], round: number): Fixture[] {
  return fixtures.filter((f) => f.round === round);
}
