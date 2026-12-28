import { useState } from 'react';
import { CalendarPlus, ChevronDown, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useScoring } from '../hooks/useScoring.js';
import { fmtDate, fmtShort, weekday } from '../lib/format.js';
import {
  Button,
  Card,
  Empty,
  ErrorBox,
  Field,
  IconButton,
  Loading,
  Segmented,
  Select,
  valueClass,
} from './ui.jsx';

/**
 * Gemeinsame Ansicht für Einzel- und Teamwertung:
 * Rangliste, Gesamt-Matrix und (für Admins) die Punkteingabe.
 */
export default function Wertung({ scoreTable, nameKey, values, manage = false, hint }) {
  const { isAdmin } = useAuth();
  const s = useScoring(scoreTable, nameKey);
  const [view, setView] = useState('list');

  if (s.loading) return <Loading />;
  if (s.error) return <ErrorBox message={s.error} />;

  const playedDays = s.days.filter((d) => s.playedDayIds.has(d.id));
  const lastDays = playedDays.slice(-4);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          {playedDays.length} von {s.days.length} Spieltagen erfasst
        </p>
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'list', label: 'Rangliste' },
            { value: 'matrix', label: 'Matrix' },
          ]}
        />
      </div>

      {s.standings.length === 0 ? (
        <Empty>Noch keine Spieler angelegt.</Empty>
      ) : view === 'list' ? (
        <RankList rows={s.standings} lastDays={lastDays} />
      ) : (
        <Matrix rows={s.standings} days={s.days} playedDayIds={s.playedDayIds} />
      )}

      {isAdmin && <AdminEntry s={s} values={values} nameKey={nameKey} />}
      {isAdmin && manage && <ManagePanel s={s} />}
      {isAdmin && hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function RankBadge({ rank }) {
  const top = rank <= 3;
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
        top ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'
      }`}
    >
      {rank}
    </span>
  );
}

function RankList({ rows, lastDays }) {
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.id} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center gap-3">
            <RankBadge rank={r.rank} />
            <span className="min-w-0 flex-1 truncate font-medium text-slate-900">{r.name}</span>
            <span className="text-right leading-tight">
              <span className="block text-xl font-bold text-slate-900">{r.total}</span>
              <span className="block text-[10px] uppercase tracking-wide text-slate-400">Total</span>
            </span>
          </div>
          {lastDays.length > 0 && (
            <div className="mt-2 flex gap-1.5 pl-11">
              {lastDays.map((d) => (
                <div key={d.id} className="w-12 text-center">
                  <div className="text-[10px] text-slate-400">{fmtShort(d.play_date)}</div>
                  <div className={`rounded-md py-1 text-sm font-semibold ${valueClass(r.byDay[d.id])}`}>
                    {r.byDay[d.id] ?? '·'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Matrix({ rows, days, playedDayIds }) {
  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <table className="min-w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-20 w-[10.5rem] min-w-[10.5rem] max-w-[10.5rem] border-b border-slate-200 bg-slate-100 px-3 py-2 text-left font-semibold text-slate-700">
              Name
            </th>
            <th className="sticky left-[10.5rem] z-20 w-16 min-w-16 border-b border-r border-slate-200 bg-slate-100 px-3 py-2 text-center font-semibold text-slate-700">
              Total
            </th>
            {days.map((d) => (
              <th
                key={d.id}
                title={fmtDate(d.play_date)}
                className={`whitespace-nowrap border-b border-slate-200 px-2 py-2 text-center text-xs font-medium ${
                  playedDayIds.has(d.id) ? 'bg-slate-100 text-slate-700' : 'bg-slate-50 text-slate-400'
                }`}
              >
                {fmtShort(d.play_date)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="sticky left-0 z-10 w-[10.5rem] min-w-[10.5rem] max-w-[10.5rem] truncate whitespace-nowrap border-b border-slate-100 bg-white px-3 py-2 font-medium text-slate-900">
                <span className="mr-2 inline-block w-5 text-right text-xs text-slate-400">{r.rank}</span>
                {r.name}
              </td>
              <td className="sticky left-[10.5rem] z-10 w-16 min-w-16 border-b border-r border-slate-100 bg-white px-3 py-2 text-center font-bold">
                {r.total}
              </td>
              {days.map((d) => (
                <td key={d.id} className="border-b border-slate-100 px-1 py-1.5 text-center">
                  <span
                    className={`inline-block min-w-[1.75rem] rounded px-1 py-0.5 text-xs font-semibold ${valueClass(
                      r.byDay[d.id],
                    )}`}
                  >
                    {r.byDay[d.id] ?? '\u00A0'}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Admin: Spieltag wählen und für alle Spieler per Tipp-Buttons eintragen. */
function AdminEntry({ s, values, nameKey }) {
  const [dayId, setDayId] = useState(
    () => (s.days.find((d) => !s.playedDayIds.has(d.id)) ?? s.days[s.days.length - 1])?.id ?? '',
  );
  const options = [...values, null]; // null = leer

  if (s.days.length === 0) return null;

  return (
    <Card className="space-y-3 border-l-4 border-emerald-700">
      <h3 className="font-semibold text-slate-900">Ergebnisse eintragen</h3>
      <Select label="Spieltag" value={dayId} onChange={(e) => setDayId(e.target.value)}>
        {s.days.map((d) => (
          <option key={d.id} value={d.id}>
            {weekday(d.play_date)} {fmtDate(d.play_date)}
            {s.playedDayIds.has(d.id) ? ' ✓' : ''}
          </option>
        ))}
      </Select>
      <ul className="divide-y divide-slate-100">
        {s.players.map((p) => {
          const current = s.scoreMap.get(`${p.id}|${dayId}`) ?? null;
          return (
            <li key={p.id} className="py-2.5">
              <div className="mb-1.5 text-sm font-medium text-slate-800">{p[nameKey] || p.name}</div>
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
              >
                {options.map((opt) => {
                  const selected = current === opt;
                  return (
                    <button
                      key={opt ?? 'leer'}
                      type="button"
                      onClick={() => s.setValue(p.id, dayId, opt)}
                      aria-pressed={selected}
                      className={`min-h-[44px] rounded-lg text-base font-semibold transition ${
                        selected
                          ? opt === null
                            ? 'bg-slate-700 text-white'
                            : `${valueClass(opt)} ring-2 ring-emerald-700`
                          : 'bg-white text-slate-600 ring-1 ring-slate-300 active:bg-slate-100'
                      } ${opt === null ? 'text-xs' : ''}`}
                    >
                      {opt === null ? 'leer' : opt}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Admin: Spieler und Spieltage anlegen, Spieler löschen. */
function ManagePanel({ s }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [date, setDate] = useState('');

  async function submitPlayer(e) {
    e.preventDefault();
    if (!name.trim()) return;
    if (await s.addPlayer(name, teamName)) {
      setName('');
      setTeamName('');
    }
  }

  async function submitDay(e) {
    e.preventDefault();
    if (!date) return;
    if (await s.addDay(date)) setDate('');
  }

  function remove(p) {
    if (
      window.confirm(
        `„${p.name}“ wirklich löschen? Alle Ergebnisse des Spielers (Einzel- und Teamwertung) werden ebenfalls gelöscht.`,
      )
    ) {
      s.removePlayer(p.id);
    }
  }

  return (
    <Card className="space-y-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left font-semibold text-slate-900"
        aria-expanded={open}
      >
        Spieler &amp; Spieltage verwalten
        <ChevronDown className={`h-5 w-5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="space-y-5 pt-1">
          <form onSubmit={submitPlayer} className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-700">Neuer Spieler</h4>
            <Field label="Name (Einzelwertung)" value={name} onChange={(e) => setName(e.target.value)} required />
            <Field
              label="Kurzname (Teamwertung, optional)"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
            />
            <Button type="submit" variant="secondary" className="w-full">
              <UserPlus className="h-4 w-4" /> Spieler hinzufügen
            </Button>
          </form>

          <form onSubmit={submitDay} className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-700">Neuer Spieltag</h4>
            <Field label="Datum" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            <Button type="submit" variant="secondary" className="w-full">
              <CalendarPlus className="h-4 w-4" /> Spieltag hinzufügen
            </Button>
          </form>

          <div>
            <h4 className="mb-1 text-sm font-semibold text-slate-700">Spieler löschen</h4>
            <ul className="divide-y divide-slate-100">
              {s.players.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-1">
                  <span className="text-sm">{p.name}</span>
                  <IconButton label={`${p.name} löschen`} onClick={() => remove(p)}>
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </IconButton>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Card>
  );
}
