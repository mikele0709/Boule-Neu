import { useMemo } from 'react';
import { supabase } from '../lib/supabase.js';
import { buildStandings } from '../lib/ranking.js';
import { useToast } from '../components/Toast.jsx';
import { useTable } from './useTable.js';

/**
 * Daten + Schreibaktionen für eine Wertung.
 * scoreTable: 'scores' (Einzelwertung) oder 'team_scores' (Teamwertung)
 */
export function useScoring(scoreTable, nameKey = 'name') {
  const { notify } = useToast();
  const players = useTable('players', [{ col: 'sort_order' }, { col: 'name' }]);
  const days = useTable('match_days', [{ col: 'play_date' }]);
  const scores = useTable(scoreTable, [{ col: 'player_id' }, { col: 'match_day_id' }]);

  const scoreMap = useMemo(
    () => new Map(scores.rows.map((r) => [`${r.player_id}|${r.match_day_id}`, r.value])),
    [scores.rows],
  );

  const standings = useMemo(
    () => buildStandings(players.rows, days.rows, scoreMap, nameKey),
    [players.rows, days.rows, scoreMap, nameKey],
  );

  // Spieltage, an denen mindestens ein Eintrag existiert
  const playedDayIds = useMemo(() => new Set(scores.rows.map((r) => r.match_day_id)), [scores.rows]);

  const loading = players.loading || days.loading || scores.loading;
  const error = players.error || days.error || scores.error;

  /** value = null löscht den Eintrag (Feld bleibt leer). */
  async function setValue(playerId, dayId, value) {
    const previous = scores.rows;
    const rest = previous.filter((r) => !(r.player_id === playerId && r.match_day_id === dayId));
    scores.setRows(value ? [...rest, { player_id: playerId, match_day_id: dayId, value }] : rest);
    const { error: err } = value
      ? await supabase
          .from(scoreTable)
          .upsert({ player_id: playerId, match_day_id: dayId, value })
      : await supabase
          .from(scoreTable)
          .delete()
          .eq('player_id', playerId)
          .eq('match_day_id', dayId);
    if (err) {
      scores.setRows(previous);
      notify(`Speichern fehlgeschlagen: ${err.message}`);
    }
  }

  async function addPlayer(name, teamName) {
    const next = players.rows.reduce((m, p) => Math.max(m, p.sort_order), 0) + 1;
    const { error: err } = await supabase
      .from('players')
      .insert({ name: name.trim(), team_name: teamName?.trim() || name.trim(), sort_order: next });
    if (err) {
      notify(`Spieler konnte nicht angelegt werden: ${err.message}`);
      return false;
    }
    await players.reload();
    return true;
  }

  async function removePlayer(id) {
    const { error: err } = await supabase.from('players').delete().eq('id', id);
    if (err) {
      notify(`Löschen fehlgeschlagen: ${err.message}`);
      return;
    }
    await Promise.all([players.reload(), scores.reload()]);
  }

  async function addDay(date) {
    const { error: err } = await supabase.from('match_days').insert({ play_date: date });
    if (err) {
      notify(
        err.code === '23505'
          ? 'Für dieses Datum gibt es schon einen Spieltag.'
          : `Spieltag konnte nicht angelegt werden: ${err.message}`,
      );
      return false;
    }
    await days.reload();
    return true;
  }

  return {
    players: players.rows,
    days: days.rows,
    scoreMap,
    standings,
    playedDayIds,
    loading,
    error,
    setValue,
    addPlayer,
    removePlayer,
    addDay,
  };
}
