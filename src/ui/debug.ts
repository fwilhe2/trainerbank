import { generateWorld, type World } from "../engine/world";
import { squadStrength, type Club } from "../engine/club";
import { fullName, overall, ATTRIBUTE_KEYS } from "../engine/player";
import { h } from "./dom";

/**
 * Phase 0 debug screen: inspect a generated world.
 * Replaced by the real game UI from Phase 1 on.
 */
export function renderDebugScreen(root: HTMLElement): void {
  let world = generateWorld("fumaga");
  let selectedClub: Club | null = null;

  const seedInput = h("input", { value: world.seed, placeholder: "seed" });

  function regenerate(): void {
    world = generateWorld(seedInput.value || "fumaga");
    selectedClub = null;
    render();
  }

  function selectClub(club: Club): void {
    selectedClub = club;
    render();
  }

  function clubTable(clubs: Club[]): HTMLElement {
    const rows = [...clubs]
      .sort((a, b) => squadStrength(b) - squadStrength(a))
      .map((club) =>
        h(
          "tr",
          { class: "clickable", onClick: () => selectClub(club) },
          h("td", {},
            h("span", {
              class: "swatch",
              style: {
                background: club.colors.primary,
                borderColor: club.colors.secondary,
              },
            }),
            club.name,
          ),
          h("td", {}, club.city),
          h("td", { class: "num" }, String(squadStrength(club))),
          h("td", { class: "num" }, club.stadiumCapacity.toLocaleString("en")),
          h("td", { class: "num" }, club.balance.toLocaleString("en")),
        ),
      );
    return h(
      "table",
      {},
      h("thead", {},
        h("tr", {},
          h("th", {}, "Club"),
          h("th", {}, "City"),
          h("th", { class: "num" }, "Strength"),
          h("th", { class: "num" }, "Stadium"),
          h("th", { class: "num" }, "Balance"),
        ),
      ),
      h("tbody", {}, ...rows),
    );
  }

  function squadTable(club: Club): HTMLElement {
    const rows = [...club.squad]
      .sort((a, b) => overall(b) - overall(a))
      .map((p) =>
        h(
          "tr",
          {},
          h("td", {}, fullName(p)),
          h("td", {}, p.position),
          h("td", { class: "num" }, String(p.age)),
          h("td", { class: "num strong" }, String(overall(p))),
          ...ATTRIBUTE_KEYS.map((key) =>
            h("td", { class: "num dim" }, String(p.attributes[key])),
          ),
        ),
      );
    return h(
      "table",
      {},
      h("thead", {},
        h("tr", {},
          h("th", {}, "Player"),
          h("th", {}, "Pos"),
          h("th", { class: "num" }, "Age"),
          h("th", { class: "num" }, "Ovr"),
          ...ATTRIBUTE_KEYS.map((key) =>
            h("th", { class: "num dim", title: key }, key.slice(0, 3)),
          ),
        ),
      ),
      h("tbody", {}, ...rows),
    );
  }

  function render(): void {
    root.replaceChildren(
      h("header", {},
        h("h1", {}, "Fumaga"),
        h("p", { class: "dim" }, "world generator debug view — Phase 0"),
        h("div", { class: "controls" },
          seedInput,
          h("button", { onClick: regenerate }, "Generate"),
        ),
      ),
      h("h2", {}, `Country: ${world.country}`),
      ...world.leagues.flatMap((league) => [
        h("h3", {}, league.name),
        clubTable(league.clubs),
      ]),
      ...(selectedClub
        ? [
            h("h3", {}, `Squad — ${selectedClub.name}`),
            squadTable(selectedClub),
          ]
        : [h("p", { class: "dim" }, "Click a club to inspect its squad.")]),
    );
  }

  render();
}
