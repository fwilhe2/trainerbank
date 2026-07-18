import type { Club } from "../engine/club";
import { fullName, overall, ATTRIBUTE_KEYS } from "../engine/player";
import { h } from "./dom";

/** Kit-color dot + club name. */
export function clubLabel(club: Club): HTMLElement {
  return h(
    "span",
    {},
    h("span", {
      class: "swatch",
      style: {
        background: club.colors.primary,
        borderColor: club.colors.secondary,
      },
    }),
    club.name,
  );
}

export function squadTable(club: Club): HTMLElement {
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
