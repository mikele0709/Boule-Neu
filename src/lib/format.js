// Datumsformate. Alle Daten kommen als 'YYYY-MM-DD' aus der Datenbank
// und werden bewusst ohne Zeitzonen-Umrechnung formatiert.

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

function parts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

/** 2026-10-07 -> 07.10. */
export function fmtShort(iso) {
  const { m, d } = parts(iso);
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.`;
}

/** 2026-10-07 -> 07.10.26 */
export function fmtMedium(iso) {
  const { y, m, d } = parts(iso);
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${String(y).slice(2)}`;
}

/** 2026-10-07 -> 07.10.2026 */
export function fmtDate(iso) {
  const { y, m, d } = parts(iso);
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

export function weekday(iso) {
  const { y, m, d } = parts(iso);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
}

export function monthShort(iso) {
  return MONTHS[parts(iso).m - 1];
}

export function dayNumber(iso) {
  return parts(iso).d;
}

/** Heutiges Datum (lokale Zeit des Geräts) als 'YYYY-MM-DD'. */
export function todayISO() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
}

/** '19:30:00' -> '19:30' */
export function fmtTime(t) {
  return t ? t.slice(0, 5) : '';
}

/** Zahl mit 2 Nachkommastellen und Komma: 1.8888 -> 1,89 */
export function fmt2(n) {
  return n === null || n === undefined ? '-' : n.toFixed(2).replace('.', ',');
}
