import type { World } from "../../engine/world";
import { squadStrength, type Club } from "../../engine/club";
import { h } from "../dom";
import { clubLabel, squadTable } from "../components";

/** World inspector: browse every generated club and squad, pick one to manage. */
export function renderWorldScreen(
  world: World,
  managedClubId: number | null,
  onManage: (clubId: number | null) => void,
): HTMLElement {
  const container = h("div", {});
  let selectedClub: Club | null = null;

  function clubTable(clubs: Club[]): HTMLElement {
    const rows = [...clubs]
      .sort((a, b) => squadStrength(b) - squadStrength(a))
      .map((club) =>
        h(
          "tr",
          {
            class: "clickable",
            onClick: () => {
              selectedClub = club;
              render();
            },
          },
          h("td", {}, clubLabel(club)),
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

  function render(): void {
    container.replaceChildren(
      h("h2", {}, `Country: ${world.country}`),
      ...world.leagues.flatMap((league) => [
        h("h3", {}, league.name),
        clubTable(league.clubs),
      ]),
      ...(selectedClub
        ? [
            h("h3", {}, `Squad — ${selectedClub.name}`),
            selectedClub.id === managedClubId
              ? h("button", { onClick: () => onManage(null) }, "Stop managing this club")
              : h("button", { class: "primary", onClick: () => onManage(selectedClub!.id) },
                  `Manage ${selectedClub.name}`),
            squadTable(selectedClub),
          ]
        : [h("p", { class: "dim" }, "Click a club to inspect its squad — and take charge of it.")]),
    );
  }

  render();
  return container;
}
