import type { Club } from "../club";
import type { Player, Position } from "../player";

export type Tactic = "defensive" | "normal" | "attacking";

export const TACTICS: readonly Tactic[] = ["defensive", "normal", "attacking"];

export interface Formation {
  name: string;
  df: number;
  mf: number;
  fw: number;
}

export const FORMATIONS: readonly Formation[] = [
  { name: "4-4-2", df: 4, mf: 4, fw: 2 },
  { name: "4-3-3", df: 4, mf: 3, fw: 3 },
  { name: "3-5-2", df: 3, mf: 5, fw: 2 },
  { name: "4-5-1", df: 4, mf: 5, fw: 1 },
  { name: "5-3-2", df: 5, mf: 3, fw: 2 },
];

/** A starting slot: the role it must fill and the player currently in it. */
export interface Slot {
  role: Position;
  player: Player;
}

export interface TeamSheet {
  club: Club;
  formation: Formation;
  tactic: Tactic;
  slots: Slot[];
}

export function rolesFor(formation: Formation): Position[] {
  return [
    "GK",
    ...Array<Position>(formation.df).fill("DF"),
    ...Array<Position>(formation.mf).fill("MF"),
    ...Array<Position>(formation.fw).fill("FW"),
  ];
}

/** Penalty for playing out of position; goalkeeping is a specialist job. */
export function positionMultiplier(role: Position, player: Player): number {
  if (role === player.position) return 1;
  if (role === "GK" || player.position === "GK") return 0.4;
  return 0.75;
}

function ratingForRole(role: Position, player: Player): number {
  const a = player.attributes;
  let raw: number;
  switch (role) {
    case "GK":
      raw = a.goalkeeping;
      break;
    case "DF":
      raw = a.tackling * 0.5 + a.positioning * 0.3 + a.pace * 0.2;
      break;
    case "MF":
      raw = a.passing * 0.4 + a.dribbling * 0.2 + a.positioning * 0.2 + a.stamina * 0.2;
      break;
    case "FW":
      raw = a.finishing * 0.5 + a.dribbling * 0.2 + a.pace * 0.2 + a.positioning * 0.1;
      break;
  }
  return raw * positionMultiplier(role, player);
}

/**
 * Greedy best XI: fill each role with the strongest remaining player for it,
 * natural positions first (keeps a striker from being parked in defense just
 * because he outscores a mediocre full-back's rating).
 */
export function autoPickXI(club: Club, formation: Formation): Slot[] {
  const roles = rolesFor(formation);
  const available = new Set(club.squad);
  const slots: Slot[] = [];
  for (const role of roles) {
    const candidates = [...available];
    const naturals = candidates.filter((p) => p.position === role);
    const pool = naturals.length > 0 ? naturals : candidates;
    const best = pool.sort((a, b) => ratingForRole(role, b) - ratingForRole(role, a))[0];
    if (!best) throw new Error("squad too small for a starting XI");
    available.delete(best);
    slots.push({ role, player: best });
  }
  return slots;
}

export function makeTeamSheet(
  club: Club,
  formation: Formation = FORMATIONS[0]!,
  tactic: Tactic = "normal",
): TeamSheet {
  return { club, formation, tactic, slots: autoPickXI(club, formation) };
}

export function benchOf(sheet: TeamSheet): Player[] {
  const starters = new Set(sheet.slots.map((s) => s.player));
  return sheet.club.squad.filter((p) => !starters.has(p));
}

export interface TeamRatings {
  goalkeeper: number;
  defense: number;
  midfield: number;
  attack: number;
}

const FALLBACK_RATING = 15;

function groupAverage(slots: readonly Slot[], role: Position): number {
  const group = slots.filter((s) => s.role === role);
  if (group.length === 0) return FALLBACK_RATING;
  return group.reduce((sum, s) => sum + ratingForRole(s.role, s.player), 0) / group.length;
}

/**
 * Team ratings from the slots currently on the field (red cards remove
 * slots, so playing short automatically weakens every line).
 */
export function teamRatings(onField: readonly Slot[]): TeamRatings {
  const goalkeeper = groupAverage(onField, "GK");
  const men = Math.min(1, onField.length / 11);
  const avgForm =
    onField.length === 0
      ? 50
      : onField.reduce((sum, s) => sum + s.player.form, 0) / onField.length;
  const formFactor = 0.95 + avgForm / 1000; // form 50 → 1.0

  const defense =
    (groupAverage(onField, "DF") * 0.75 + goalkeeper * 0.25) *
    Math.sqrt(men) * formFactor;
  const midfield = groupAverage(onField, "MF") * men * formFactor;
  const attack =
    (groupAverage(onField, "FW") * 0.8 + groupAverage(onField, "MF") * 0.2) *
    men * formFactor;

  return { goalkeeper, defense, midfield, attack };
}

/** Average stamina of the outfield — drives late-game fatigue. */
export function teamStamina(onField: readonly Slot[]): number {
  const outfield = onField.filter((s) => s.role !== "GK");
  if (outfield.length === 0) return 50;
  return outfield.reduce((sum, s) => sum + s.player.attributes.stamina, 0) / outfield.length;
}
