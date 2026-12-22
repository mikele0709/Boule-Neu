// Berechnung von Wertungen. Reine Funktionen, ohne React/Supabase (testbar).

export const SINGLE_VALUES = ['0', '1', '2', '3', 'x'];
export const TEAM_VALUES = ['1', '0', 'x'];

const isNum = (v) => v === '0' || v === '1' || v === '2' || v === '3';

/**
 * Standard-Wettkampf-Rang: 1, 2, 3, 4, 4, 4, 7 ...
 * `rows` muss bereits absteigend nach `total` sortiert sein.
 */
export function assignRanks(rows) {
  let rank = 0;
  return rows.map((row, i) => {
    if (i === 0 || row.total !== rows[i - 1].total) rank = i + 1;
    return { ...row, rank };
  });
}

/**
 * @param players   [{id, name, team_name, sort_order}]
 * @param scoreMap  Map  "playerId|dayId" -> '0'|'1'|'2'|'3'|'x'
 * @param days      [{id, play_date}]
 * @param nameKey   'name' | 'team_name'
 * @returns Zeilen sortiert nach TOTAL absteigend (bei Gleichstand: Reihenfolge der Spielerliste)
 */
export function buildStandings(players, days, scoreMap, nameKey = 'name') {
  const rows = players.map((p) => {
    let total = 0;
    let played = 0;
    let absences = 0;
    const byDay = {};
    for (const d of days) {
      const v = scoreMap.get(`${p.id}|${d.id}`);
      if (v === undefined) continue;
      byDay[d.id] = v;
      if (v === 'x') absences += 1;
      else if (isNum(v)) {
        total += Number(v);
        played += 1;
      }
    }
    const avg = played > 0 ? total / played : null;
    // "Tage" = alle eingetragenen Tage des Spielers (gespielt + Fehlzeiten)
    const avgTimesDays = avg === null ? null : avg * (played + absences);
    return {
      id: p.id,
      name: p[nameKey] || p.name,
      total,
      played,
      absences,
      avg,
      avgTimesDays,
      byDay,
    };
  });
  // Array.sort ist stabil: bei Gleichstand bleibt die Listenreihenfolge erhalten.
  rows.sort((a, b) => b.total - a.total);
  return assignRanks(rows);
}

/** Sortierung nach Schnitt (absteigend, "-" ans Ende, bei Gleichstand nach TOTAL). */
export function sortByAverage(rows) {
  return [...rows].sort((a, b) => {
    if (a.avg === null && b.avg === null) return b.total - a.total;
    if (a.avg === null) return 1;
    if (b.avg === null) return -1;
    return b.avg - a.avg || b.total - a.total;
  });
}
