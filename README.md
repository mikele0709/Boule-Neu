# Boule-Club App

Mobile Web-App für Einzelwertung, Teamwertung, Statistik, Termine, Mitteilungen und Clubmeister.
Alle Clubmitglieder sehen alles ohne Login, nur die zwei Admins können nach dem Login schreiben.

**Stack:** React (Vite) · Tailwind CSS · Lucide Icons · Supabase (PostgreSQL + Auth)

## 1. Supabase einrichten

1. Auf [supabase.com](https://supabase.com) ein neues Projekt anlegen.
2. **SQL Editor** öffnen, den kompletten Inhalt von `supabase/schema.sql` einfügen und ausführen.
   Das legt Tabellen, Zugriffsregeln (Row Level Security) und die Startdaten an
   (14 Spieler, 52 Mittwochs-Spieltage, deine bisherigen Ergebnisse).
3. **Authentication → Users → Add user**: zwei Benutzer mit E-Mail und Passwort anlegen
   („Auto Confirm User“ aktivieren).
4. Im SQL Editor die beiden Benutzer zu Admins machen (E-Mail-Adressen anpassen):

   ```sql
   insert into public.admins (user_id)
   select id from auth.users
   where email in ('admin1@beispiel.de', 'admin2@beispiel.de')
   on conflict do nothing;
   ```

5. **Authentication → Sign In / Providers → Email**: „Allow new users to sign up“ ausschalten,
   damit sich niemand sonst registrieren kann.

## 2. Umgebungsvariablen

Unter **Project Settings → API** die **Project URL** und den **anon public** Key kopieren.
Datei `.env.example` nach `.env` kopieren und ausfüllen:

```
VITE_SUPABASE_URL=https://DEIN-PROJEKT.supabase.co
VITE_SUPABASE_ANON_KEY=dein-anon-public-key
```

Der anon Key ist öffentlich und darf im Frontend stehen. Geschützt wird über die
Row-Level-Security-Regeln: Schreiben darf nur, wer in der Tabelle `admins` steht.
Den `service_role` Key niemals verwenden.

## 3. Lokal starten

```bash
npm install
npm run dev      # Entwicklung: http://localhost:5173
npm test         # Tests der Berechnungen (Rang, Schnitt, ...)
npm run build    # Produktions-Build im Ordner dist/
```

## 4. Veröffentlichen

Der Ordner `dist/` ist eine statische Seite. Einfach bei Netlify, Vercel, Cloudflare Pages
oder GitHub Pages hosten:

- Build-Befehl: `npm run build`, Ausgabeordner: `dist`
- Die beiden `VITE_…` Variablen in den Einstellungen des Hosters eintragen
  (sie werden beim Build eingebaut).
- Den Link an die Clubmitglieder schicken.

## Bedienung für Admins

- **Admin Login** (oben rechts) → E-Mail und Passwort.
- **Einzelwertung / Teamwertung:** Spieltag wählen, pro Spieler auf 0 / 1 / 2 / 3 / x / leer tippen.
  Neue Spieler und Spieltage sowie das Löschen von Spielern gibt es unter
  „Spieler & Spieltage verwalten“ in der Einzelwertung (gilt auch für die Teamwertung).
- **Termine, Mitteilungen, Clubmeister:** Buttons zum Hinzufügen, Stift zum Bearbeiten,
  Papierkorb zum Löschen. Mitteilungen lassen sich anpinnen.

## Berechnung

- **Total** = Summe der Zahlenwerte, **Rang** nach Total absteigend, bei Gleichstand gleicher Rang
  (1, 2, 3, 4, 4, 4, 7 …).
- **Fehlzeiten** = Anzahl „x“.
- **Schnitt** = Total ÷ gespielte Tage (nur Zahlenwerte), 2 Nachkommastellen, bei 0 gespielten Tagen „-“.
- **Schnitt × Tage** = Schnitt × alle eingetragenen Tage des Spielers (gespielt + Fehlzeiten).

## Projektstruktur

```
supabase/schema.sql        Tabellen, RLS-Regeln, Startdaten
src/lib/ranking.js         Rang- und Schnitt-Berechnung (getestet)
src/hooks/                 Auth, Datenladen, Schreibaktionen
src/components/            Tabs, Admin-Login, gemeinsame Wertungsansicht, UI-Bausteine
src/tabs/                  die 6 Bereiche
```
