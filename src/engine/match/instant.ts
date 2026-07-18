import type { Rng } from "../rng";

/**
 * Phase 1 result model: turn the two squad strengths into expected goals and
 * sample a scoreline from Poisson distributions. The minute-by-minute engine
 * (Phase 2) will replace this for the player's own match; AI-vs-AI matchdays
 * keep using it.
 *
 * Calibration targets (checked by tests): ~2.6–3.0 total goals per game,
 * home sides winning clearly more often than away sides, ~25% draws.
 */

const BASE_XG = 1.35;
const HOME_BONUS = 0.25;
/** How strongly a strength gap shifts expected goals. */
const STRENGTH_SLOPE = 0.05;

export interface Scoreline {
  homeGoals: number;
  awayGoals: number;
}

export function expectedGoals(ownStrength: number, oppStrength: number, home: boolean): number {
  const raw =
    BASE_XG * Math.exp(STRENGTH_SLOPE * (ownStrength - oppStrength)) +
    (home ? HOME_BONUS : 0);
  return Math.min(4.0, Math.max(0.2, raw));
}

export function simulateInstant(
  rng: Rng,
  homeStrength: number,
  awayStrength: number,
): Scoreline {
  return {
    homeGoals: poisson(rng, expectedGoals(homeStrength, awayStrength, true)),
    awayGoals: poisson(rng, expectedGoals(awayStrength, homeStrength, false)),
  };
}

/** Knuth's Poisson sampler; fine for the small lambdas football produces. */
export function poisson(rng: Rng, lambda: number): number {
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng.next();
  } while (p > limit);
  return k - 1;
}
