import type { Rng } from "../rng";
import type { Player } from "../player";
import {
  teamRatings,
  teamStamina,
  type Slot,
  type Tactic,
  type TeamSheet,
} from "./tactics";
import * as say from "./commentary";

export type Side = "home" | "away";

export type MatchEventType =
  | "kickoff"
  | "goal"
  | "save"
  | "miss"
  | "block"
  | "yellow"
  | "red"
  | "sub"
  | "halftime"
  | "fulltime";

export interface MatchEvent {
  minute: number;
  type: MatchEventType;
  side: Side | null;
  text: string;
}

/** Chance frequency and scoring calibrated against the instant model. */
const CHANCE_RATE = 0.21;
const CONVERSION = 0.27;
const HOME_BONUS = 1.05;
const YELLOW_RATE = 0.017;
const DIRECT_RED_RATE = 0.0008;
const MAX_SUBS = 3;

interface TeamState {
  sheet: TeamSheet;
  onField: Slot[];
  yellows: Set<number>;
  sentOff: Player[];
  subsUsed: number;
  /** Players who already appeared and left — can't come back on. */
  gone: Set<number>;
}

/**
 * Minute-by-minute match simulation, steppable so the UI can pace it, pause
 * it, and apply substitutions or tactic changes between minutes.
 */
export class MatchSim {
  minute = 0;
  finished = false;
  homeGoals = 0;
  awayGoals = 0;
  readonly events: MatchEvent[] = [];
  private readonly teams: Record<Side, TeamState>;

  constructor(
    private readonly rng: Rng,
    home: TeamSheet,
    away: TeamSheet,
  ) {
    this.teams = {
      home: MatchSim.initTeam(home),
      away: MatchSim.initTeam(away),
    };
    this.push(0, "kickoff", null, say.kickoffText(rng, home.club.name, away.club.name));
  }

  private static initTeam(sheet: TeamSheet): TeamState {
    return {
      sheet,
      onField: [...sheet.slots],
      yellows: new Set(),
      sentOff: [],
      subsUsed: 0,
      gone: new Set(),
    };
  }

  onField(side: Side): Slot[] {
    return this.teams[side].onField;
  }

  bench(side: Side): Player[] {
    const team = this.teams[side];
    const active = new Set(team.onField.map((s) => s.player.id));
    return team.sheet.club.squad.filter(
      (p) => !active.has(p.id) && !team.gone.has(p.id),
    );
  }

  subsLeft(side: Side): number {
    return MAX_SUBS - this.teams[side].subsUsed;
  }

  setTactic(side: Side, tactic: Tactic): void {
    this.teams[side].sheet.tactic = tactic;
  }

  tactic(side: Side): Tactic {
    return this.teams[side].sheet.tactic;
  }

  /** Swap `off` (on the field) for `on` (on the bench). Keeps the slot's role. */
  substitute(side: Side, off: Player, on: Player): boolean {
    if (this.finished) return false;
    const team = this.teams[side];
    if (team.subsUsed >= MAX_SUBS) return false;
    const slot = team.onField.find((s) => s.player.id === off.id);
    if (!slot) return false;
    if (!this.bench(side).some((p) => p.id === on.id)) return false;
    team.gone.add(off.id);
    slot.player = on;
    team.subsUsed++;
    this.push(this.minute, "sub", side, say.subText(this.rng, off, on));
    return true;
  }

  /** Advance one minute; returns the events it produced. */
  step(): MatchEvent[] {
    if (this.finished) return [];
    const before = this.events.length;
    this.minute++;

    for (const side of ["home", "away"] as const) {
      this.attackMinute(side);
      this.disciplineMinute(side);
    }

    if (this.minute === 45) {
      this.push(45, "halftime", null, say.halftimeText(
        this.clubName("home"), this.clubName("away"), this.homeGoals, this.awayGoals,
      ));
    }
    if (this.minute >= 90) {
      this.finished = true;
      this.push(90, "fulltime", null, say.fulltimeText(
        this.clubName("home"), this.clubName("away"), this.homeGoals, this.awayGoals,
      ));
    }
    return this.events.slice(before);
  }

  private clubName(side: Side): string {
    return this.teams[side].sheet.club.name;
  }

  private strengthContext(side: Side) {
    const team = this.teams[side];
    const ratings = teamRatings(team.onField);
    const bonus = side === "home" ? HOME_BONUS : 1;
    // Tired teams fade after the hour, scaled by how leggy the XI is.
    const stamina = teamStamina(team.onField);
    const fatigue =
      1 - (Math.max(0, this.minute - 60) / 30) * 0.25 * (1 - stamina / 99);
    const tactic = team.sheet.tactic;
    const chanceMult = tactic === "attacking" ? 1.2 : tactic === "defensive" ? 0.8 : 1;
    const defenseMult = tactic === "attacking" ? 0.85 : tactic === "defensive" ? 1.15 : 1;
    return {
      midfield: ratings.midfield * bonus * fatigue,
      attack: ratings.attack * bonus * fatigue,
      defense: ratings.defense * defenseMult * fatigue,
      chanceMult,
    };
  }

  private attackMinute(side: Side): void {
    const opponent: Side = side === "home" ? "away" : "home";
    const own = this.strengthContext(side);
    const opp = this.strengthContext(opponent);

    const possession = own.midfield / (own.midfield + opp.midfield || 1);
    const chanceProb = Math.min(0.2, Math.max(0.02, CHANCE_RATE * possession * own.chanceMult));
    if (!this.rng.chance(chanceProb)) return;

    const shooter = this.pickShooter(side);
    if (!shooter) return;

    const ratio = own.attack / (own.attack + opp.defense || 1);
    const shooterFactor = 0.8 + shooter.attributes.finishing / 250;
    // ratio ≈ 0.5 between equal sides → ~13-14% of chances go in.
    const pGoal = Math.min(0.5, Math.max(0.04, CONVERSION * ratio * shooterFactor));

    if (this.rng.chance(pGoal)) {
      if (side === "home") this.homeGoals++;
      else this.awayGoals++;
      this.push(this.minute, "goal", side, say.goalText(this.rng, shooter, this.clubName(side)));
      return;
    }
    const keeper = this.teams[opponent].onField.find((s) => s.role === "GK")?.player ?? null;
    const roll = this.rng.next();
    if (roll < 0.5) {
      this.push(this.minute, "save", side, say.saveText(this.rng, shooter, keeper));
    } else if (roll < 0.85) {
      this.push(this.minute, "miss", side, say.missText(this.rng, shooter));
    } else {
      this.push(this.minute, "block", side, say.blockText(this.rng, shooter));
    }
  }

  private pickShooter(side: Side): Player | null {
    const onField = this.teams[side].onField;
    if (onField.length === 0) return null;
    const weights = onField.map((slot) => {
      const roleWeight = { FW: 4, MF: 2, DF: 0.5, GK: 0.05 }[slot.role];
      return roleWeight * (0.5 + slot.player.attributes.finishing / 99);
    });
    return onField[this.rng.weighted(weights)]!.player;
  }

  private disciplineMinute(side: Side): void {
    const team = this.teams[side];
    if (team.onField.length === 0) return;
    const cardMult = team.sheet.tactic === "defensive" ? 1.2 : 1;

    if (this.rng.chance(YELLOW_RATE * cardMult)) {
      const victim = this.pickCardTarget(team);
      if (victim) {
        if (team.yellows.has(victim.player.id)) {
          this.sendOff(side, victim, say.secondYellowText(this.rng, victim.player));
        } else {
          team.yellows.add(victim.player.id);
          this.push(this.minute, "yellow", side, say.yellowText(this.rng, victim.player));
        }
      }
    }
    if (this.rng.chance(DIRECT_RED_RATE)) {
      const victim = this.pickCardTarget(team);
      if (victim) this.sendOff(side, victim, say.redText(this.rng, victim.player));
    }
  }

  private pickCardTarget(team: TeamState): Slot | null {
    if (team.onField.length === 0) return null;
    const weights = team.onField.map((slot) => {
      const roleWeight = { DF: 3, MF: 2, FW: 1, GK: 0.3 }[slot.role];
      // Booked players tread carefully — second yellows happen, but rarely.
      return roleWeight * (team.yellows.has(slot.player.id) ? 0.25 : 1);
    });
    return team.onField[this.rng.weighted(weights)]!;
  }

  private sendOff(side: Side, slot: Slot, text: string): void {
    const team = this.teams[side];
    team.onField = team.onField.filter((s) => s !== slot);
    team.sentOff.push(slot.player);
    team.gone.add(slot.player.id);
    this.push(this.minute, "red", side, text);
  }

  private push(minute: number, type: MatchEventType, side: Side | null, text: string): void {
    this.events.push({ minute, type, side, text });
  }
}
