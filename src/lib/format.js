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

const WEEKDAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

/** 2026-10-07 -> Mittwoch */
export function weekdayLong(iso) {
  const { y, m, d } = parts(iso);
  return WEEKDAYS_LONG[new Date(y, m - 1, d).getDay()];
}

/** 2026-10-07 -> Mittwoch, 07.10.2026 */
export function fmtDateLong(iso) {
  return `${weekdayLong(iso)}, ${fmtDate(iso)}`;
}

function lastSunday(year, month) {
  const lastDay = new Date(year, month, 0).getDate();
  return lastDay - new Date(year, month - 1, lastDay).getDay();
}

/** Deutsche Sommerzeit: ab letztem Sonntag im März bis einschließlich Samstag vor dem letzten Sonntag im Oktober. */
export function isSummerTime(iso) {
  const { y, m, d } = parts(iso);
  if (m < 3 || m > 10) return false;
  if (m > 3 && m < 10) return true;
  if (m === 3) return d >= lastSunday(y, 3);
  return d < lastSunday(y, 10);
}

/** Vorgegebene Termin-Uhrzeit: Sommerzeit 14:30, Winterzeit 14:00. */
export function defaultEventTime(iso) {
  return isSummerTime(iso) ? '14:30' : '14:00';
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
