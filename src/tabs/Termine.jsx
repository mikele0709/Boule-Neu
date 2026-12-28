import { useState } from 'react';
import { ChevronDown, Clock, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useTable } from '../hooks/useTable.js';
import { supabase } from '../lib/supabase.js';
import { useToast } from '../components/Toast.jsx';
import {
  dayNumber,
  defaultEventTime,
  fmtDateLong,
  fmtTime,
  monthShort,
  todayISO,
  weekday,
} from '../lib/format.js';
import { Button, Empty, ErrorBox, Field, IconButton, Loading, Modal } from '../components/ui.jsx';

export default function Termine() {
  const { isAdmin } = useAuth();
  const { notify } = useToast();
  const { rows, loading, error, reload } = useTable('events', [
    { col: 'event_date' },
    { col: 'event_time' },
  ]);
  const [showPast, setShowPast] = useState(false);
  const [editing, setEditing] = useState(null); // null = geschlossen, {} = neu

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  const today = todayISO();
  const upcoming = rows.filter((e) => e.event_date >= today);
  const past = rows.filter((e) => e.event_date < today).reverse();

  async function remove(ev) {
    if (!window.confirm(`Termin „${ev.title}“ löschen?`)) return;
    const { error: err } = await supabase.from('events').delete().eq('id', ev.id);
    if (err) notify(`Löschen fehlgeschlagen: ${err.message}`);
    else reload();
  }

  return (
    <div className="space-y-4">
      {isAdmin && (
        <Button onClick={() => setEditing({})} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" /> Termin hinzufügen
        </Button>
      )}

      {upcoming.length === 0 ? (
        <Empty>Keine anstehenden Termine.</Empty>
      ) : (
        <ul className="space-y-2">
          {upcoming.map((ev) => (
            <EventCard key={ev.id} ev={ev} isAdmin={isAdmin} onEdit={setEditing} onDelete={remove} />
          ))}
        </ul>
      )}

      {past.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowPast((v) => !v)}
            aria-expanded={showPast}
            className="flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            Vergangene Termine ({past.length})
            <ChevronDown className={`h-4 w-4 transition ${showPast ? 'rotate-180' : ''}`} />
          </button>
          {showPast && (
            <ul className="mt-2 space-y-2">
              {past.map((ev) => (
                <EventCard
                  key={ev.id}
                  ev={ev}
                  past
                  isAdmin={isAdmin}
                  onEdit={setEditing}
                  onDelete={remove}
                />
              ))}
            </ul>
          )}
        </div>
      )}

      {editing && (
        <EventForm
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

function EventCard({ ev, past = false, isAdmin, onEdit, onDelete }) {
  return (
    <li
      className={`flex gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 ${
        past ? 'opacity-60' : ''
      }`}
    >
      <div
        className={`flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-lg ${
          past ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-800'
        }`}
      >
        <span className="text-[11px] font-medium uppercase">{weekday(ev.event_date)}</span>
        <span className="text-2xl font-bold leading-none">{dayNumber(ev.event_date)}</span>
        <span className="text-[11px] uppercase">{monthShort(ev.event_date)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-slate-900">{ev.title}</h3>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-slate-600">
          <span>{fmtDateLong(ev.event_date)}</span>
          {ev.event_time && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {fmtTime(ev.event_time)} Uhr
            </span>
          )}
          {ev.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {ev.location}
            </span>
          )}
        </p>
        {ev.description && (
          <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">{ev.description}</p>
        )}
      </div>
      {isAdmin && (
        <div className="flex shrink-0 flex-col">
          <IconButton label="Termin bearbeiten" onClick={() => onEdit(ev)}>
            <Pencil className="h-4 w-4" />
          </IconButton>
          <IconButton label="Termin löschen" onClick={() => onDelete(ev)}>
            <Trash2 className="h-4 w-4 text-red-600" />
          </IconButton>
        </div>
      )}
    </li>
  );
}

const DEFAULT_LOCATION = 'Vereinsheim';
const DEFAULT_TITLE = 'Boule';

function EventForm({ initial, onClose, onSaved }) {
  const { notify } = useToast();
  const [form, setForm] = useState({
    event_date: initial.event_date || '',
    event_time: initial.id ? fmtTime(initial.event_time) : defaultEventTime(todayISO()),
    title: initial.id ? initial.title || '' : initial.title ?? DEFAULT_TITLE,
    location: initial.id ? initial.location || '' : initial.location ?? DEFAULT_LOCATION,
    description: initial.description || '',
  });
  const [busy, setBusy] = useState(false);
  const [timeTouched, setTimeTouched] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function setDate(e) {
    const event_date = e.target.value;
    setForm((f) => ({
      ...f,
      event_date,
      event_time: !initial.id && !timeTouched && event_date ? defaultEventTime(event_date) : f.event_time,
    }));
  }

  function setTime(e) {
    setTimeTouched(true);
    set('event_time')(e);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      event_date: form.event_date,
      event_time: form.event_time || null,
      title: form.title.trim(),
      location: form.location.trim() || null,
      description: form.description.trim() || null,
    };
    const { error: err } = initial.id
      ? await supabase.from('events').update(payload).eq('id', initial.id)
      : await supabase.from('events').insert(payload);
    setBusy(false);
    if (err) notify(`Speichern fehlgeschlagen: ${err.message}`);
    else onSaved();
  }

  return (
    <Modal title={initial.id ? 'Termin bearbeiten' : 'Neuer Termin'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Datum" type="date" required value={form.event_date} onChange={setDate} />
          <Field label="Uhrzeit" type="time" value={form.event_time} onChange={setTime} />
        </div>
        <Field label="Titel" required value={form.title} onChange={set('title')} />
        <Field label="Ort" value={form.location} onChange={set('location')} />
        <Field
          label="Beschreibung (optional)"
          as="textarea"
          rows={3}
          value={form.description}
          onChange={set('description')}
        />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Speichern …' : 'Speichern'}
        </Button>
      </form>
    </Modal>
  );
}
