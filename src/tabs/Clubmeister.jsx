import { useState } from 'react';
import { Crown, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useTable } from '../hooks/useTable.js';
import { supabase } from '../lib/supabase.js';
import { useToast } from '../components/Toast.jsx';
import { Button, Empty, ErrorBox, Field, IconButton, Loading, Modal } from '../components/ui.jsx';

export default function Clubmeister() {
  const { isAdmin } = useAuth();
  const { notify } = useToast();
  const { rows, loading, error, reload } = useTable('champions', [
    { col: 'year', asc: false },
    { col: 'created_at', asc: false },
  ]);
  const [editing, setEditing] = useState(null);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  async function remove(c) {
    if (!window.confirm(`Eintrag ${c.year} – ${c.name} löschen?`)) return;
    const { error: err } = await supabase.from('champions').delete().eq('id', c.id);
    if (err) notify(`Löschen fehlgeschlagen: ${err.message}`);
    else reload();
  }

  return (
    <div className="space-y-4">
      {isAdmin && (
        <Button onClick={() => setEditing({})} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" /> Clubmeister hinzufügen
        </Button>
      )}

      {rows.length === 0 ? (
        <Empty>Noch keine Clubmeister eingetragen.</Empty>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="grid grid-cols-[5rem_1fr] bg-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <span>Jahr</span>
            <span>Clubmeister</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {rows.map((c) => (
              <li key={c.id} className="grid grid-cols-[5rem_1fr_auto] items-center px-4 py-2.5">
                <span className="font-bold tabular-nums text-emerald-800">{c.year}</span>
                <span className="flex items-center gap-2 font-medium text-slate-900">
                  <Crown className="h-4 w-4 shrink-0 text-amber-500" />
                  {c.name}
                </span>
                {isAdmin ? (
                  <span className="flex">
                    <IconButton label="Bearbeiten" onClick={() => setEditing(c)}>
                      <Pencil className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Löschen" onClick={() => remove(c)}>
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </IconButton>
                  </span>
                ) : (
                  <span />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {editing && (
        <ChampionForm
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

function ChampionForm({ initial, onClose, onSaved }) {
  const { notify } = useToast();
  const [year, setYear] = useState(initial.year ?? new Date().getFullYear());
  const [name, setName] = useState(initial.name || '');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const payload = { year: Number(year), name: name.trim() };
    const { error: err } = initial.id
      ? await supabase.from('champions').update(payload).eq('id', initial.id)
      : await supabase.from('champions').insert(payload);
    setBusy(false);
    if (err) notify(`Speichern fehlgeschlagen: ${err.message}`);
    else onSaved();
  }

  return (
    <Modal title={initial.id ? 'Eintrag bearbeiten' : 'Neuer Clubmeister'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <Field
          label="Jahr"
          type="number"
          inputMode="numeric"
          min="1900"
          max="2100"
          required
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
        <Field label="Name des Clubmeisters" required value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Speichern …' : 'Speichern'}
        </Button>
      </form>
    </Modal>
  );
}
