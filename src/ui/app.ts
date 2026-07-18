import type { Fixture } from "../engine/fixtures";
import { clubById, newGame, playRound, type GameState } from "../engine/season";
import type { MatchResult } from "../engine/table";
import { generateWorld } from "../engine/world";
import { h } from "./dom";
import { renderMatchScreen } from "./screens/match";
import { renderSeasonScreen } from "./screens/season";
import { renderWorldScreen } from "./screens/world";

type Tab = "season" | "world";

interface MatchLaunch {
  leagueIndex: number;
  fixture: Fixture;
}

export function renderApp(root: HTMLElement): void {
  let state: GameState = newGame(generateWorld("trainerbank"));
  let tab: Tab = "season";
  let activeMatch: MatchLaunch | null = null;

  const seedInput = h("input", { value: state.world.seed, placeholder: "seed" });

  function newWorld(): void {
    state = newGame(generateWorld(seedInput.value || "trainerbank"));
    activeMatch = null;
    render();
  }

  function startMatch(launch: MatchLaunch): void {
    activeMatch = launch;
    render();
  }

  function finishMatch(result: MatchResult): void {
    playRound(state, result);
    activeMatch = null;
    tab = "season";
    render();
  }

  function tabButton(id: Tab, label: string): HTMLElement {
    return h(
      "button",
      {
        class: tab === id ? "tab active" : "tab",
        onClick: () => {
          tab = id;
          render();
        },
      },
      label,
    );
  }

  function render(): void {
    if (activeMatch) {
      // The match takes over the screen; no navigation until it's finished.
      root.replaceChildren(
        h("header", {}, h("h1", {}, "Trainerbank")),
        renderMatchScreen(state, activeMatch, finishMatch),
      );
      return;
    }

    const managedNote =
      state.managedClubId != null
        ? h("span", { class: "dim" }, `Managing ${clubById(state, state.managedClubId).name}`)
        : h("span", { class: "dim" }, "Spectating — pick a club in the World tab");

    root.replaceChildren(
      h("header", {},
        h("h1", {}, "Trainerbank"),
        h("div", { class: "controls" },
          seedInput,
          h("button", { onClick: newWorld }, "New world"),
          managedNote,
          h("span", { class: "spacer" }),
          tabButton("season", "Season"),
          tabButton("world", "World"),
        ),
      ),
      tab === "season"
        ? renderSeasonScreen(state, render, startMatch)
        : renderWorldScreen(state.world, state.managedClubId, (clubId) => {
            state.managedClubId = clubId;
            render();
          }),
    );
  }

  render();
}
