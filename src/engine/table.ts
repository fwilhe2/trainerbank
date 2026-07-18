export interface MatchResult {
  round: number;
  homeId: number;
  awayId: number;
  homeGoals: number;
  awayGoals: number;
}

export interface TableRow {
  clubId: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export function goalDifference(row: TableRow): number {
  return row.goalsFor - row.goalsAgainst;
}

/** Standings sorted by points, then goal difference, then goals scored. */
export function computeTable(
  clubIds: readonly number[],
  results: readonly MatchResult[],
): TableRow[] {
  const rows = new Map<number, TableRow>();
  for (const id of clubIds) {
    rows.set(id, {
      clubId: id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
    });
  }

  for (const result of results) {
    const home = rows.get(result.homeId);
    const away = rows.get(result.awayId);
    if (!home || !away) continue;
    apply(home, result.homeGoals, result.awayGoals);
    apply(away, result.awayGoals, result.homeGoals);
  }

  return [...rows.values()].sort(
    (a, b) =>
      b.points - a.points ||
      goalDifference(b) - goalDifference(a) ||
      b.goalsFor - a.goalsFor ||
      a.clubId - b.clubId,
  );
}

function apply(row: TableRow, scored: number, conceded: number): void {
  row.played++;
  row.goalsFor += scored;
  row.goalsAgainst += conceded;
  if (scored > conceded) {
    row.won++;
    row.points += 3;
  } else if (scored === conceded) {
    row.drawn++;
    row.points += 1;
  } else {
    row.lost++;
  }
}
