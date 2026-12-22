import { useEffect, useState } from 'react';
import { BarChart3, CalendarDays, Crown, Megaphone, Target, Trophy, Users } from 'lucide-react';
import { configured } from './lib/supabase.js';
import Tabs from './components/Tabs.jsx';
import AdminLogin from './components/AdminLogin.jsx';
import Einzelwertung from './tabs/Einzelwertung.jsx';
import Teamwertung from './tabs/Teamwertung.jsx';
import Statistik from './tabs/Statistik.jsx';
import Termine from './tabs/Termine.jsx';
import Mitteilungen from './tabs/Mitteilungen.jsx';
import Clubmeister from './tabs/Clubmeister.jsx';

const TABS = [
  { id: 'einzel', label: 'Einzelwertung', icon: Trophy, Component: Einzelwertung },
  { id: 'team', label: 'Teamwertung', icon: Users, Component: Teamwertung },
  { id: 'statistik', label: 'Statistik', icon: BarChart3, Component: Statistik },
  { id: 'termine', label: 'Termine', icon: CalendarDays, Component: Termine },
  { id: 'mitteilungen', label: 'Mitteilungen', icon: Megaphone, Component: Mitteilungen },
  { id: 'clubmeister', label: 'Clubmeister', icon: Crown, Component: Clubmeister },
];

function tabFromHash() {
  const id = window.location.hash.replace('#', '');
  return TABS.some((t) => t.id === id) ? id : TABS[0].id;
}

export default function App() {
  const [active, setActive] = useState(tabFromHash);

  // Tab im URL-Hash merken, damit Links direkt auf einen Bereich zeigen können
  useEffect(() => {
    window.history.replaceState(null, '', `#${active}`);
  }, [active]);

  const Current = TABS.find((t) => t.id === active).Component;

  return (
    <div className="min-h-screen">
      <header className="bg-emerald-700 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Target className="h-7 w-7 text-emerald-200" />
            <div className="leading-tight">
              <h1 className="text-lg font-bold">Boule-Club</h1>
              <p className="text-xs text-emerald-200">Saison 2026/27 · mittwochs</p>
            </div>
          </div>
          {configured && <AdminLogin />}
        </div>
      </header>

      <Tabs tabs={TABS} active={active} onChange={setActive} />

      <main className="mx-auto max-w-3xl px-3 py-4 pb-16">
        {configured ? <Current /> : <SetupHint />}
      </main>
    </div>
  );
}

function SetupHint() {
  return (
    <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
      <p className="font-semibold">Supabase ist noch nicht verbunden.</p>
      <p className="mt-1">
        Lege im Projektordner eine Datei <code>.env</code> mit <code>VITE_SUPABASE_URL</code> und{' '}
        <code>VITE_SUPABASE_ANON_KEY</code> an (siehe <code>.env.example</code>) und starte die App neu.
      </p>
    </div>
  );
}
