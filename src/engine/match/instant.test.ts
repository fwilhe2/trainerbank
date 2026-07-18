import { describe, expect, it } from "vitest";
import { Rng } from "../rng";
import { poisson, simulateInstant } from "./instant";

describe("simulateInstant", () => {
  it("produces football-like results between equal sides", () => {
    const rng = new Rng("calibration");
    const n = 5000;
    let goals = 0;
    let homeWins = 0;
    let draws = 0;
    let awayWins = 0;
    for (let i = 0; i < n; i++) {
      const { homeGoals, awayGoals } = simulateInstant(rng, 60, 60);
      goals += homeGoals + awayGoals;
      if (homeGoals > awayGoals) homeWins++;
      else if (homeGoals === awayGoals) draws++;
      else awayWins++;
    }
    const avgGoals = goals / n;
    expect(avgGoals).toBeGreaterThan(2.4);
    expect(avgGoals).toBeLessThan(3.2);
    // Home advantage: noticeably more home than away wins.
    expect(homeWins / n).toBeGreaterThan(awayWins / n + 0.05);
    expect(draws / n).toBeGreaterThan(0.15);
    expect(draws / n).toBeLessThan(0.35);
  });

  it("lets clearly stronger sides win most matches", () => {
    const rng = new Rng("favorite");
    let strongerWins = 0;
    const n = 2000;
    for (let i = 0; i < n; i++) {
      // Strong side away, to make sure strength beats home advantage.
      const { homeGoals, awayGoals } = simulateInstant(rng, 50, 70);
      if (awayGoals > homeGoals) strongerWins++;
    }
    expect(strongerWins / n).toBeGreaterThan(0.6);
  });

  it("never produces negative goals and rarely absurd ones", () => {
    const rng = new Rng("bounds");
    let max = 0;
    for (let i = 0; i < 5000; i++) {
      const { homeGoals, awayGoals } = simulateInstant(rng, 90, 30);
      expect(homeGoals).toBeGreaterThanOrEqual(0);
      expect(awayGoals).toBeGreaterThanOrEqual(0);
      max = Math.max(max, homeGoals, awayGoals);
    }
    expect(max).toBeLessThanOrEqual(14);
  });
});

describe("poisson", () => {
  it("matches its mean", () => {
    const rng = new Rng("poisson");
    const n = 20000;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += poisson(rng, 1.5);
    expect(sum / n).toBeGreaterThan(1.42);
    expect(sum / n).toBeLessThan(1.58);
  });
});
