import { useState } from 'react';
import { Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { Button, Field, Modal } from './ui.jsx';

/** Dezenter Admin-Button für den Seitenkopf. */
export default function AdminLogin() {
  const { session, isAdmin, signIn, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: err } = await signIn(email.trim(), password);
    setBusy(false);
    if (err) {
      setError('Anmeldung fehlgeschlagen. Bitte E-Mail und Passwort prüfen.');
      return;
    }
    setPassword('');
    setOpen(false);
  }

  if (session) {
    return (
      <div className="flex items-center gap-1 text-xs text-emerald-100">
        {isAdmin ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-900/60 px-2 py-1">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin
          </span>
        ) : (
          <span className="rounded-full bg-emerald-900/60 px-2 py-1">Kein Admin-Konto</span>
        )}
        <button
          type="button"
          onClick={signOut}
          aria-label="Abmelden"
          title="Abmelden"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-emerald-800"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs text-emerald-200 hover:bg-emerald-800 hover:text-white"
      >
        <Lock className="h-3.5 w-3.5" /> Admin Login
      </button>
      {open && (
        <Modal title="Admin Login" onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="space-y-3">
            <Field
              label="E-Mail"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Field
              label="Passwort"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <p className="text-sm text-red-700">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? 'Anmelden …' : 'Anmelden'}
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}
