import type { Fixture } from "../../engine/fixtures";
import { MatchSim, type Side } from "../../engine/match/engine";
import {
  benchOf,
  makeTeamSheet,
  positionMultiplier,
  FORMATIONS,
  TACTICS,
  type Tactic,
  type TeamSheet,
} from "../../engine/match/tactics";
import { fullName, overall, type Player } from "../../engine/player";
import { clubById, managedMatchRng, type GameState } from "../../engine/season";
import type { MatchResult } from "../../engine/table";
import { h } from "../dom";

const SPEEDS = { normal: 450, fast: 100 } as const;

/**
 * The interactive matchday: line-up screen, then the live ticker with
 * pause/speed control, tactic changes and substitutions, then full-time.
 */
export function renderMatchScreen(
  state: GameState,
  launch: { leagueIndex: number; fixture: Fixture },
  onDone: (result: MatchResult) => void,
): HTMLElement {
  const container = h("div", {});
  const { fixture } = launch;
  const homeClub = clubById(state, fixture.homeId);
  const awayClub = clubById(state, fixture.awayId);
  const playerSide: Side = fixture.homeId === state.managedClubId ? "home" : "away";
  const playerClub = playerSide === "home" ? homeClub : awayClub;
  const oppClub = playerSide === "home" ? awayClub : homeClub;

  let sheet = makeTeamSheet(playerClub);
  const oppSheet = makeTeamSheet(oppClub);
  let selectedSlot = -1;

  // ---------- setup stage ----------

  function playerRow(p: Player, extra: string): HTMLElement[] {
    return [
      h("td", {}, fullName(p)),
      h("td", { class: extra }, p.position),
      h("td", { class: "num" }, String(overall(p))),
    ];
  }

  function renderSetup(): void {
    const starters = h(
      "table",
      {},
      h("thead", {}, h("tr", {},
        h("th", {}, "Role"), h("th", {}, "Player"), h("th", {}, "Pos"), h("th", { class: "num" }, "Ovr"),
      )),
      h("tbody", {},
        ...sheet.slots.map((slot, i) =>
          h("tr",
            {
              class: `clickable ${i === selectedSlot ? "selected" : ""}`,
              onClick: () => { selectedSlot = i; renderSetup(); },
            },
            h("td", { class: "dim" }, slot.role),
            ...playerRow(
              slot.player,
              positionMultiplier(slot.role, slot.player) < 1 ? "warn" : "",
            ),
          ),
        ),
      ),
    );

    const bench = h(
      "table",
      {},
      h("thead", {}, h("tr", {},
        h("th", {}, "Bench"), h("th", {}, "Pos"), h("th", { class: "num" }, "Ovr"),
      )),
      h("tbody", {},
        ...benchOf(sheet).map((p) =>
          h("tr",
            {
              class: selectedSlot >= 0 ? "clickable" : "dim",
              onClick: () => {
                if (selectedSlot < 0) return;
                sheet.slots[selectedSlot]!.player = p;
                selectedSlot = -1;
                renderSetup();
              },
            },
            ...playerRow(p, ""),
          ),
        ),
      ),
    );

    const formationSelect = h("select", {});
    for (const f of FORMATIONS) {
      const opt = h("option", { value: f.name }, f.name);
      if (f === sheet.formation) opt.selected = true;
      formationSelect.append(opt);
    }
    formationSelect.addEventListener("change", () => {
      const formation = FORMATIONS.find((f) => f.name === formationSelect.value)!;
      sheet = makeTeamSheet(playerClub, formation, sheet.tactic);
      selectedSlot = -1;
      renderSetup();
    });

    const tacticSelect = h("select", {});
    for (const t of TACTICS) {
      const opt = h("option", { value: t }, t);
      if (t === sheet.tactic) opt.selected = true;
      tacticSelect.append(opt);
    }
    tacticSelect.addEventListener("change", () => {
      sheet.tactic = tacticSelect.value as Tactic;
    });

    container.replaceChildren(
      h("h2", {}, `Matchday ${fixture.round}: ${homeClub.name} vs ${awayClub.name}`),
      h("p", { class: "dim" },
        `You are ${playerClub.name} (${playerSide}). Opponent lines up in a ${oppSheet.formation.name}.`,
      ),
      h("div", { class: "controls" },
        h("span", {}, "Formation: "), formationSelect,
        h("span", {}, "Tactic: "), tacticSelect,
        h("button", {
          onClick: () => {
            sheet.slots = makeTeamSheet(playerClub, sheet.formation, sheet.tactic).slots;
            selectedSlot = -1;
            renderSetup();
          },
        }, "Auto pick"),
        h("span", { class: "spacer" }),
        h("button", { class: "primary", onClick: startMatch }, "Kick off"),
      ),
      h("p", { class: "dim" }, "Click a starter, then a bench player, to swap them."),
      h("div", { class: "league-block" }, starters, bench),
    );
  }

  // ---------- live stage ----------

  function startMatch(): void {
    const homeSheet = playerSide === "home" ? sheet : oppSheet;
    const awaySheet = playerSide === "away" ? sheet : oppSheet;
    const sim = new MatchSim(managedMatchRng(state), homeSheet, awaySheet);

    let timer: ReturnType<typeof setInterval> | null = null;

    const scoreboard = h("div", { class: "scoreboard" });
    const feed = h("div", { class: "feed" });
    const subControls = h("div", { class: "controls" });
    const speedControls = h("div", { class: "controls" });

    function updateScoreboard(): void {
      scoreboard.replaceChildren(
        h("span", { class: "score-club" }, homeClub.name),
        h("span", { class: "score strong" }, `${sim.homeGoals} : ${sim.awayGoals}`),
        h("span", { class: "score-club score-away" }, awayClub.name),
        h("span", { class: "score-minute dim" }, sim.finished ? "FT" : `${sim.minute}'`),
      );
    }

    function appendEvents(events: typeof sim.events): void {
      for (const e of events) {
        const own = e.side === playerSide;
        const cls =
          e.type === "goal" ? (own ? "ev-goal-own" : "ev-goal-opp")
          : e.type === "red" ? "ev-red"
          : e.type === "yellow" ? "ev-yellow"
          : e.type === "halftime" || e.type === "fulltime" ? "ev-break"
          : "";
        feed.append(h("div", { class: `ev ${cls}` },
          h("span", { class: "dim" }, `${e.minute}'  `), e.text));
      }
      if (events.length > 0) feed.scrollTop = feed.scrollHeight;
    }

    function stopTimer(): void {
      if (timer) clearInterval(timer);
      timer = null;
      renderSpeedControls();
      renderSubControls();
    }

    function tick(): void {
      const events = sim.step();
      appendEvents(events);
      updateScoreboard();
      if (events.some((e) => e.type === "halftime") || sim.finished) {
        stopTimer();
      }
      if (sim.finished) renderFinished();
    }

    function run(ms: number): void {
      stopTimer();
      timer = setInterval(tick, ms);
      renderSpeedControls();
      renderSubControls();
    }

    function skipToEnd(): void {
      stopTimer();
      while (!sim.finished) appendEvents(sim.step());
      updateScoreboard();
      renderFinished();
    }

    function renderSpeedControls(): void {
      if (sim.finished) {
        speedControls.replaceChildren();
        return;
      }
      speedControls.replaceChildren(
        h("button", { onClick: stopTimer }, "⏸ Pause"),
        h("button", { onClick: () => run(SPEEDS.normal) }, "▶ Play"),
        h("button", { onClick: () => run(SPEEDS.fast) }, "⏩ Fast"),
        h("button", { onClick: skipToEnd }, "⏭ Skip to end"),
        h("span", { class: "dim status" }, timer ? "" : "paused — adjust tactics or make a sub"),
      );
    }

    function renderSubControls(): void {
      if (sim.finished) {
        subControls.replaceChildren();
        return;
      }
      if (timer) {
        subControls.replaceChildren(
          h("span", { class: "dim" }, `Subs left: ${sim.subsLeft(playerSide)} — pause to manage the team`),
        );
        return;
      }
      const tacticSelect = h("select", {});
      for (const t of TACTICS) {
        const opt = h("option", { value: t }, t);
        if (t === sim.tactic(playerSide)) opt.selected = true;
        tacticSelect.append(opt);
      }
      tacticSelect.addEventListener("change", () => {
        sim.setTactic(playerSide, tacticSelect.value as Tactic);
      });

      const offSelect = h("select", {});
      for (const slot of sim.onField(playerSide)) {
        offSelect.append(h("option", { value: String(slot.player.id) },
          `${slot.role} ${fullName(slot.player)} (${overall(slot.player)})`));
      }
      const onSelect = h("select", {});
      for (const p of sim.bench(playerSide)) {
        onSelect.append(h("option", { value: String(p.id) },
          `${p.position} ${fullName(p)} (${overall(p)})`));
      }
      const subButton = h("button", {
        onClick: () => {
          const off = sim.onField(playerSide).find((s) => String(s.player.id) === offSelect.value)?.player;
          const on = sim.bench(playerSide).find((p) => String(p.id) === onSelect.value);
          if (off && on && sim.substitute(playerSide, off, on)) {
            appendEvents([sim.events.at(-1)!]);
            renderSubControls();
          }
        },
      }, `Substitute (${sim.subsLeft(playerSide)} left)`);

      subControls.replaceChildren(
        h("span", {}, "Tactic: "), tacticSelect,
        h("span", {}, "Off: "), offSelect,
        h("span", {}, "On: "), onSelect,
        sim.subsLeft(playerSide) > 0 ? subButton : h("span", { class: "dim" }, "no subs left"),
      );
    }

    function renderFinished(): void {
      speedControls.replaceChildren(
        h("button", {
          class: "primary",
          onClick: () =>
            onDone({
              round: fixture.round,
              homeId: fixture.homeId,
              awayId: fixture.awayId,
              homeGoals: sim.homeGoals,
              awayGoals: sim.awayGoals,
            }),
        }, "Continue"),
      );
      subControls.replaceChildren();
    }

    container.replaceChildren(scoreboard, speedControls, subControls, feed);
    updateScoreboard();
    appendEvents(sim.events);
    renderSpeedControls();
    renderSubControls();
  }

  renderSetup();
  return container;
}
