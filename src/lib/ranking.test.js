import test from 'node:test';
import assert from 'node:assert/strict';
import { assignRanks, buildStandings, sortByAverage } from './ranking.js';

const days = [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }];

function map(entries) {
  return new Map(Object.entries(entries));
}

test('Rang bei Gleichstand: 1, 2, 3, 4, 4, 4, 7', () => {
  const rows = [20, 17, 14, 12, 12, 12, 11].map((total, i) => ({ id: i, total }));
  assert.deepEqual(
    assignRanks(rows).map((r) => r.rank),
    [1, 2, 3, 4, 4, 4, 7],
  );
});

test('Schnitt, Fehlzeiten und Schnitt × Tage', () => {
  const players = [{ id: 'a', name: 'A' }];
  const s = buildStandings(players, days, map({ 'a|d1': '3', 'a|d2': 'x', 'a|d3': '2' }));
  const r = s[0];
  assert.equal(r.total, 5);
  assert.equal(r.absences, 1);
  assert.equal(r.avg, 2.5);
  assert.equal(r.avgTimesDays, 7.5); // 2,5 × 3 eingetragene Tage
});

test('0 gespielte Tage: Schnitt ist null (Anzeige "-"), kein Fehler', () => {
  const players = [{ id: 'a', name: 'A' }];
  const s = buildStandings(players, days, map({ 'a|d1': 'x', 'a|d2': 'x' }));
  assert.equal(s[0].avg, null);
  assert.equal(s[0].avgTimesDays, null);
  assert.equal(s[0].absences, 2);
});

test('Sortierung nach Schnitt: Spieler ohne Schnitt am Ende', () => {
  const players = [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
    { id: 'c', name: 'C' },
  ];
  const s = buildStandings(
    players,
    days,
    map({ 'a|d1': 'x', 'b|d1': '1', 'b|d2': '1', 'c|d1': '3' }),
  );
  assert.deepEqual(
    sortByAverage(s).map((r) => r.name),
    ['C', 'B', 'A'],
  );
});
