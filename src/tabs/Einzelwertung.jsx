import Wertung from '../components/Wertung.jsx';
import { SINGLE_VALUES } from '../lib/ranking.js';

export default function Einzelwertung() {
  return <Wertung scoreTable="scores" nameKey="name" values={SINGLE_VALUES} manage />;
}
