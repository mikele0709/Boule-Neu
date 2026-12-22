import { useMemo, useState } from 'react';
import { Pencil, Pin, PinOff, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useTable } from '../hooks/useTable.js';
import { supabase } from '../lib/supabase.js';
import { useToast } from '../components/Toast.jsx';
import { fmtDate, todayISO } from '../lib/format.js';
import { Button, Empty, ErrorBox, Field, IconButton, Loading, Modal } from '../components/ui.jsx';

export default function Mitteilungen() {
  const { isAdmin } = useAuth();
  const { notify } = useToast();
  const { rows, loading, error, reload } = useTable('announcements', [
    { col: 'published_on', asc: false },
    { col: 'created_at', asc: false },
  ]);
  const [editing, setEditing] = useState(null);

  // Angepinnte Mitteilungen oben (Array.sort ist stabil, die Datumsreihenfolge bleibt erhalten)
  const items = useMemo(() => [...rows].sort((a, b) => Number(b.pinned) - Number(a.pinned)), [rows]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  async function togglePin(item) {
    const { error: err } = await supabase
      .from('announcements')
      .update({ pinned: !item.pinned })
      .eq('id', item.id);
    if (err) notify(`Speichern fehlgeschlagen: ${err.message}`);
    else reload();
  }

  async function remove(item) {
    if (!window.confirm(`Mitteilung „${item.title}“ löschen?`)) return;
    const { error: err } = await supabase.from('announcements').delete().eq('id', item.id);
    if (err) notify(`Löschen fehlgeschlagen: ${err.message}`);
    else reload();
  }

  return (
    <div className="space-y-4">
      {isAdmin && (
        <Button onClick={() => setEditing({})} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" /> Mitteilung schreiben
        </Button>
      )}

      {items.length === 0 ? (
        <Empty>Keine Mitteilungen vorhanden.</Empty>
      ) : (
        <ul className="space-y-3">
          {items.map((m) => (
            <li
              key={m.id}
              className={`rounded-xl bg-white p-4 shadow-sm ring-1 ${
                m.pinned ? 'ring-2 ring-emerald-600' : 'ring-slate-200'
              }`}
            >
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  {m.pinned && (
                    <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                      <Pin className="h-3 w-3" /> Angepinnt
                    </span>
                  )}
                  <h3 className="text-base font-semibold text-slate-900">{m.title}</h3>
                  <p className="text-xs text-slate-500">{fmtDate(m.published_on)}</p>
                </div>
                {isAdmin && (
                  <div className="flex shrink-0">
                    <IconButton label={m.pinned ? 'Nicht mehr anpinnen' : 'Anpinnen'} onClick={() => togglePin(m)}>
                      {m.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                    </IconButton>
                    <IconButton label="Bearbeiten" onClick={() => setEditing(m)}>
                      <Pencil className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Löschen" onClick={() => remove(m)}>
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </IconButton>
                  </div>
                )}
              </div>
              {m.body && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{m.body}</p>}
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <AnnouncementForm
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

function AnnouncementForm({ initial, onClose, onSaved }) {
  const { notify } = useToast();
  const [form, setForm] = useState({
    title: initial.title || '',
    body: initial.body || '',
    published_on: initial.published_on || todayISO(),
    pinned: Boolean(initial.pinned),
  });
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const payload = { ...form, title: form.title.trim() };
    const { error: err } = initial.id
      ? await supabase.from('announcements').update(payload).eq('id', initial.id)
      : await supabase.from('announcements').insert(payload);
    setBusy(false);
    if (err) notify(`Speichern fehlgeschlagen: ${err.message}`);
    else onSaved();
  }

  return (
    <Modal title={initial.id ? 'Mitteilung bearbeiten' : 'Neue Mitteilung'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <Field
          label="Titel"
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <Field
          label="Datum"
          type="date"
          required
          value={form.published_on}
          onChange={(e) => setForm({ ...form, published_on: e.target.value })}
        />
        <Field
          label="Text"
          as="textarea"
          rows={6}
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
        />
        <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            className="h-5 w-5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
            checked={form.pinned}
            onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
          />
          Oben anpinnen
        </label>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Speichern …' : 'Speichern'}
        </Button>
      </form>
    </Modal>
  );
}
