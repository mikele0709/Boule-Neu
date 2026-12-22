import Wertung from '../components/Wertung.jsx';
import { TEAM_VALUES } from '../lib/ranking.js';

export default function Teamwertung() {
  return (
    <Wertung
      scoreTable="team_scores"
      nameKey="team_name"
      values={TEAM_VALUES}
      hint="Spieler und Spieltage werden im Tab „Einzelwertung“ verwaltet."
    />
  );
}
