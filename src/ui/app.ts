import { generateWorld } from "../engine/world";
import { newGame, type GameState } from "../engine/season";
import { h } from "./dom";
import { renderSeasonScreen } from "./screens/season";
import { renderWorldScreen } from "./screens/world";

type Tab = "season" | "world";

export function renderApp(root: HTMLElement): void {
  let state: GameState = newGame(generateWorld("fumaga"));
  let tab: Tab = "season";

  const seedInput = h("input", { value: state.world.seed, placeholder: "seed" });

  function newWorld(): void {
    state = newGame(generateWorld(seedInput.value || "fumaga"));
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
    root.replaceChildren(
      h("header", {},
        h("h1", {}, "Fumaga"),
        h("div", { class: "controls" },
          seedInput,
          h("button", { onClick: newWorld }, "New world"),
          h("span", { class: "spacer" }),
          tabButton("season", "Season"),
          tabButton("world", "World"),
        ),
      ),
      tab === "season"
        ? renderSeasonScreen(state, render)
        : renderWorldScreen(state.world),
    );
  }

  render();
}
