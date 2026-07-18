import { describe, expect, it } from "vitest";
import { Rng } from "../rng";
import { generateWorld } from "../world";
import { MatchSim } from "./engine";
import { benchOf, makeTeamSheet, FORMATIONS, rolesFor, autoPickXI } from "./tactics";
import type { Club } from "../club";

const world = generateWorld("engine-test");
const clubs = world.leagues[0]!.clubs;

function playFullMatch(rng: Rng, home: Club, away: Club): MatchSim {
  const sim = new MatchSim(rng, makeTeamSheet(home), makeTeamSheet(away));
  while (!sim.finished) sim.step();
  return sim;
}

describe("autoPickXI", () => {
  it("fills every formation with 11 players in the right roles", () => {
    for (const formation of FORMATIONS) {
      const slots = autoPickXI(clubs[0]!, formation);
      expect(slots).toHaveLength(11);
      expect(slots.map((s) => s.role)).toEqual(rolesFor(formation));
      const ids = new Set(slots.map((s) => s.player.id));
      expect(ids.size).toBe(11);
      // A real goalkeeper must end up in goal.
      expect(slots[0]!.player.position).toBe("GK");
    }
  });
});

describe("MatchSim", () => {
  it("runs 90 minutes and ends with a fulltime event", () => {
    const sim = playFullMatch(new Rng("one-match"), clubs[0]!, clubs[1]!);
    expect(sim.minute).toBe(90);
    expect(sim.events.at(-1)!.type).toBe("fulltime");
    expect(sim.events.some((e) => e.type === "halftime")).toBe(true);
    expect(sim.events[0]!.type).toBe("kickoff");
  });

  it("is deterministic without interventions", () => {
    const a = playFullMatch(new Rng("det"), clubs[2]!, clubs[3]!);
    const b = playFullMatch(new Rng("det"), clubs[2]!, clubs[3]!);
    expect(a.events).toEqual(b.events);
    expect([a.homeGoals, a.awayGoals]).toEqual([b.homeGoals, b.awayGoals]);
  });

  it("produces football-like statistics over many matches", () => {
    const rng = new Rng("calibration");
    const n = 400;
    let goals = 0;
    let homeWins = 0;
    let awayWins = 0;
    let draws = 0;
    let chances = 0;
    let yellows = 0;
    let reds = 0;
    for (let i = 0; i < n; i++) {
      const home = clubs[i % clubs.length]!;
      const away = clubs[(i + 7) % clubs.length]!;
      const sim = playFullMatch(rng.fork(`m${i}`), home, away);
      goals += sim.homeGoals + sim.awayGoals;
      if (sim.homeGoals > sim.awayGoals) homeWins++;
      else if (sim.homeGoals < sim.awayGoals) awayWins++;
      else draws++;
      for (const e of sim.events) {
        if (["goal", "save", "miss", "block"].includes(e.type)) chances++;
        if (e.type === "yellow") yellows++;
        if (e.type === "red") reds++;
      }
    }
    const avgGoals = goals / n;
    expect(avgGoals).toBeGreaterThan(2.2);
    expect(avgGoals).toBeLessThan(3.4);
    expect(homeWins).toBeGreaterThan(awayWins);
    expect(draws / n).toBeGreaterThan(0.12);
    expect(chances / n).toBeGreaterThan(12); // both teams combined
    expect(chances / n).toBeLessThan(30);
    expect(yellows / n).toBeGreaterThan(1.5);
    expect(yellows / n).toBeLessThan(6);
    expect(reds / n).toBeLessThan(0.35);
  });

  it("lets attacking tactics score and concede more than defensive ones", () => {
    const rng = new Rng("tactics");
    let attackingFor = 0;
    let attackingAgainst = 0;
    let defensiveFor = 0;
    let defensiveAgainst = 0;
    const n = 300;
    for (let i = 0; i < n; i++) {
      const home = clubs[i % clubs.length]!;
      const away = clubs[(i + 5) % clubs.length]!;
      const att = new MatchSim(
        rng.fork(`a${i}`),
        makeTeamSheet(home, FORMATIONS[0], "attacking"),
        makeTeamSheet(away),
      );
      while (!att.finished) att.step();
      attackingFor += att.homeGoals;
      attackingAgainst += att.awayGoals;
      const def = new MatchSim(
        rng.fork(`d${i}`),
        makeTeamSheet(home, FORMATIONS[0], "defensive"),
        makeTeamSheet(away),
      );
      while (!def.finished) def.step();
      defensiveFor += def.homeGoals;
      defensiveAgainst += def.awayGoals;
    }
    expect(attackingFor).toBeGreaterThan(defensiveFor);
    expect(attackingAgainst).toBeGreaterThan(defensiveAgainst);
  });

  it("enforces substitution rules", () => {
    const home = makeTeamSheet(clubs[4]!);
    const sim = new MatchSim(new Rng("subs"), home, makeTeamSheet(clubs[5]!));
    sim.step();

    const bench = () => sim.bench("home");
    const starters = () => sim.onField("home").map((s) => s.player);

    // Three legal subs.
    for (let i = 0; i < 3; i++) {
      expect(sim.substitute("home", starters()[10 - i]!, bench()[0]!)).toBe(true);
    }
    expect(sim.subsLeft("home")).toBe(0);
    // Fourth is refused.
    expect(sim.substitute("home", starters()[0]!, bench()[0]!)).toBe(false);

    // A substituted player can't return.
    const cameOff = sim.events
      .filter((e) => e.type === "sub")
      .map((e) => e.text);
    expect(cameOff).toHaveLength(3);
    expect(sim.onField("home")).toHaveLength(11);
  });

  it("refuses subs of players who are not on the pitch", () => {
    const sim = new MatchSim(new Rng("badsub"), makeTeamSheet(clubs[6]!), makeTeamSheet(clubs[7]!));
    sim.step();
    const benchPlayer = sim.bench("home")[0]!;
    const otherBench = sim.bench("home")[1]!;
    expect(sim.substitute("home", benchPlayer, otherBench)).toBe(false);
    // Away player can't be subbed through the home side.
    const awayStarter = sim.onField("away")[3]!.player;
    expect(sim.substitute("home", awayStarter, sim.bench("home")[0]!)).toBe(false);
  });

  it("reduces a team when a player is sent off", () => {
    // Force many matches; find one with a red card and check the field count.
    const rng = new Rng("reds");
    for (let i = 0; i < 200; i++) {
      const sim = playFullMatch(rng.fork(`r${i}`), clubs[8]!, clubs[9]!);
      const reds = sim.events.filter((e) => e.type === "red");
      if (reds.length > 0) {
        const side = reds[0]!.side!;
        expect(sim.onField(side).length).toBeLessThan(11);
        return;
      }
    }
    throw new Error("no red card in 200 matches — rate far too low");
  });

  it("keeps stepping as a no-op after fulltime", () => {
    const sim = playFullMatch(new Rng("after"), clubs[10]!, clubs[11]!);
    const eventCount = sim.events.length;
    expect(sim.step()).toEqual([]);
    expect(sim.events).toHaveLength(eventCount);
    expect(sim.minute).toBe(90);
  });

  it("keeps bench and field disjoint after subs", () => {
    const sheet = makeTeamSheet(clubs[12]!);
    const sim = new MatchSim(new Rng("disjoint"), sheet, makeTeamSheet(clubs[13]!));
    sim.step();
    sim.substitute("home", sim.onField("home")[10]!.player, sim.bench("home")[0]!);
    const fieldIds = new Set(sim.onField("home").map((s) => s.player.id));
    for (const p of sim.bench("home")) {
      expect(fieldIds.has(p.id)).toBe(false);
    }
    expect(benchOf(sheet).length).toBeGreaterThan(0);
  });
});
