import type { Club } from "../../engine/club";
import type { Fixture } from "../../engine/fixtures";
import {
  advanceToNextSeason,
  leagueTable,
  nextManagedFixture,
  playRestOfSeason,
  playRound,
  resultsForRound,
  seasonFinished,
  totalRounds,
  PROMOTION_SPOTS,
  type GameState,
} from "../../engine/season";
import { goalDifference, type TableRow } from "../../engine/table";
import { h } from "../dom";
import { clubLabel } from "../components";

/** Season hub: advance matchdays, launch the live match, watch the tables. */
export function renderSeasonScreen(
  state: GameState,
  rerender: () => void,
  onPlayMatch: (launch: { leagueIndex: number; fixture: Fixture }) => void,
): HTMLElement {
  const rounds = totalRounds(state);
  const lastPlayed = state.round - 1;

  function clubById(id: number): Club {
    for (const league of state.world.leagues) {
      const club = league.clubs.find((c) => c.id === id);
      if (club) return club;
    }
    throw new Error(`unknown club ${id}`);
  }

  function standings(leagueIndex: number): HTMLElement {
    const table = leagueTable(state, leagueIndex);
    const isTop = leagueIndex === 0;
    const zoneClass = (position: number): string => {
      if (isTop && position > table.length - PROMOTION_SPOTS) return "zone-down";
      if (!isTop && position <= PROMOTION_SPOTS) return "zone-up";
      return "";
    };
    const rows = table.map((row: TableRow, i) =>
      h(
        "tr",
        {
          class: `${zoneClass(i + 1)} ${
            row.clubId === state.managedClubId ? "managed" : ""
          }`,
        },
        h("td", { class: "num dim" }, String(i + 1)),
        h("td", {}, clubLabel(clubById(row.clubId))),
        h("td", { class: "num" }, String(row.played)),
        h("td", { class: "num" }, String(row.won)),
        h("td", { class: "num" }, String(row.drawn)),
        h("td", { class: "num" }, String(row.lost)),
        h("td", { class: "num" }, `${row.goalsFor}:${row.goalsAgainst}`),
        h("td", { class: "num" }, String(goalDifference(row))),
        h("td", { class: "num strong" }, String(row.points)),
      ),
    );
    return h(
      "table",
      {},
      h("thead", {},
        h("tr", {},
          h("th", { class: "num" }, "#"),
          h("th", {}, "Club"),
          h("th", { class: "num" }, "P"),
          h("th", { class: "num" }, "W"),
          h("th", { class: "num" }, "D"),
          h("th", { class: "num" }, "L"),
          h("th", { class: "num" }, "Goals"),
          h("th", { class: "num" }, "GD"),
          h("th", { class: "num" }, "Pts"),
        ),
      ),
      h("tbody", {}, ...rows),
    );
  }

  function latestResults(leagueIndex: number): HTMLElement | null {
    if (lastPlayed < 1) return null;
    const results = resultsForRound(state, leagueIndex, lastPlayed);
    return h(
      "div",
      { class: "results" },
      h("h4", {}, `Matchday ${lastPlayed}`),
      ...results.map((r) =>
        h(
          "div",
          { class: "result-line" },
          h("span", { class: "result-home" }, clubLabel(clubById(r.homeId))),
          h("span", { class: "result-score strong" }, `${r.homeGoals} : ${r.awayGoals}`),
          h("span", { class: "result-away" }, clubLabel(clubById(r.awayId))),
        ),
      ),
    );
  }

  function history(): HTMLElement | null {
    if (state.history.length === 0) return null;
    return h(
      "div",
      {},
      h("h3", {}, "Past seasons"),
      ...state.history
        .slice()
        .reverse()
        .map((record) =>
          h(
            "p",
            {},
            h("span", { class: "strong" }, `Season ${record.season}: `),
            `${record.champion} won the title. `,
            h("span", { class: "dim" },
              `Promoted: ${record.promoted.join(", ")}. Relegated: ${record.relegated.join(", ")}.`,
            ),
          ),
        ),
    );
  }

  const finished = seasonFinished(state);
  const status = finished
    ? `Season ${state.season} — final table`
    : lastPlayed === 0
      ? `Season ${state.season} — not started`
      : `Season ${state.season} — matchday ${lastPlayed}/${rounds}`;

  const managed = nextManagedFixture(state);
  const controls = finished
    ? [
        h("button", {
          onClick: () => { advanceToNextSeason(state); rerender(); },
        }, "Start next season"),
      ]
    : managed
      ? [
          h("button", { class: "primary", onClick: () => onPlayMatch(managed) },
            `Play match vs ${clubById(
              managed.fixture.homeId === state.managedClubId
                ? managed.fixture.awayId
                : managed.fixture.homeId,
            ).name}`,
          ),
          h("button", { onClick: () => { playRound(state); rerender(); } }, "Quick sim matchday"),
          h("button", { onClick: () => { playRestOfSeason(state); rerender(); } }, "Sim season"),
        ]
      : [
          h("button", { onClick: () => { playRound(state); rerender(); } }, "Play matchday"),
          h("button", { onClick: () => { playRestOfSeason(state); rerender(); } }, "Play season"),
        ];

  return h(
    "div",
    {},
    h("div", { class: "controls" },
      ...controls,
      h("span", { class: "status strong" }, status),
    ),
    ...state.world.leagues.flatMap((league, i) => [
      h("h3", {}, league.name),
      h("div", { class: "league-block" },
        standings(i),
        latestResults(i),
      ),
    ]),
    history(),
  );
}
