import type { Rng } from "../rng";
import type { Player } from "../player";

/**
 * Turns match events into varied text. Kept apart from the engine so the
 * simulation stays pure numbers and the flavor can grow independently.
 */

function pick(rng: Rng, lines: string[]): string {
  return lines[Math.floor(rng.next() * lines.length)]!;
}

export function kickoffText(rng: Rng, home: string, away: string): string {
  return pick(rng, [
    `The referee gets ${home} against ${away} underway.`,
    `Kick-off! ${home} host ${away}.`,
    `We're off — ${home} take on ${away}.`,
  ]);
}

export function goalText(rng: Rng, scorer: Player, club: string): string {
  const n = scorer.lastName;
  return pick(rng, [
    `GOAL! ${n} finishes coolly for ${club}!`,
    `GOAL! A thunderous strike by ${n}!`,
    `GOAL! ${n} rises highest and heads it in for ${club}!`,
    `GOAL! ${n} taps in at the far post!`,
    `GOAL! ${n} curls it into the top corner — no chance for the keeper!`,
  ]);
}

export function saveText(rng: Rng, shooter: Player, keeper: Player | null): string {
  const k = keeper ? keeper.lastName : "the keeper";
  return pick(rng, [
    `${shooter.lastName} tests ${k}, who holds on well.`,
    `Fine save! ${k} tips ${shooter.lastName}'s effort over the bar.`,
    `${shooter.lastName} shoots from distance — comfortable for ${k}.`,
    `${k} gets down quickly to deny ${shooter.lastName}.`,
  ]);
}

export function missText(rng: Rng, shooter: Player): string {
  return pick(rng, [
    `${shooter.lastName} drags it wide!`,
    `So close! ${shooter.lastName}'s shot skims the crossbar.`,
    `${shooter.lastName} blazes it over from a promising position.`,
    `${shooter.lastName} should have scored there — wide of the post.`,
  ]);
}

export function blockText(rng: Rng, shooter: Player): string {
  return pick(rng, [
    `${shooter.lastName}'s effort is blocked by a desperate lunge.`,
    `A crowd of defenders smothers ${shooter.lastName}'s shot.`,
    `${shooter.lastName} winds up, but the shot is charged down.`,
  ]);
}

export function yellowText(rng: Rng, player: Player): string {
  return pick(rng, [
    `${player.lastName} goes into the book for a late challenge.`,
    `Yellow card: ${player.lastName} pulls back his man.`,
    `Cynical foul by ${player.lastName} — a booking.`,
  ]);
}

export function secondYellowText(rng: Rng, player: Player): string {
  return pick(rng, [
    `Second yellow! ${player.lastName} is off!`,
    `${player.lastName} fouls again and sees red — down to ten!`,
  ]);
}

export function redText(rng: Rng, player: Player): string {
  return pick(rng, [
    `Straight red! ${player.lastName} is sent off for a dreadful tackle!`,
    `The referee doesn't hesitate — ${player.lastName} sees red!`,
  ]);
}

export function subText(rng: Rng, off: Player, on: Player): string {
  return pick(rng, [
    `Substitution: ${on.lastName} replaces ${off.lastName}.`,
    `${off.lastName} makes way for ${on.lastName}.`,
  ]);
}

export function halftimeText(home: string, away: string, hg: number, ag: number): string {
  return `Half-time: ${home} ${hg} : ${ag} ${away}.`;
}

export function fulltimeText(home: string, away: string, hg: number, ag: number): string {
  return `Full-time! ${home} ${hg} : ${ag} ${away}.`;
}
