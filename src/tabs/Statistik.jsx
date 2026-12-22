import { useMemo, useState } from 'react';
import { useScoring } from '../hooks/useScoring.js';
import { sortByAverage } from '../lib/ranking.js';
import { fmt2 } from '../lib/format.js';
import { ErrorBox, Loading, Segmented } from '../components/ui.jsx';

export default function Statistik() {
  const s = useScoring('scores', 'name');
  const [sort, setSort] = useState('total');

  const rows = useMemo(
    () => (sort === 'avg' ? sortByAverage(s.standings) : s.standings),
    [s.standings, sort],
  );

  if (s.loading) return <Loading />;
  if (s.error) return <ErrorBox message={s.error} />;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">Auswertung der Einzelwertung</h2>
        <Segmented
          value={sort}
          onChange={setSort}
          options={[
            { value: 'total', label: 'Nach Total' },
            { value: 'avg', label: 'Nach Schnitt' },
          ]}
        />
      </div>

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[22rem] text-sm">
          <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-2 py-2 text-center">Rang</th>
              <th className="px-2 py-2 text-left">Name</th>
              <th className="px-2 py-2 text-right">Total</th>
              <th className="px-2 py-2 text-right">Fehl&shy;zeiten</th>
              <th className="px-2 py-2 text-right">Schnitt</th>
              <th className="px-2 py-2 text-right">Schnitt&nbsp;×&nbsp;Tage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-2 py-2.5 text-center font-semibold text-slate-600">{r.rank}</td>
                <td className="whitespace-nowrap px-2 py-2.5 font-medium text-slate-900">{r.name}</td>
                <td className="px-2 py-2.5 text-right font-bold">{r.total}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">{r.absences}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">{fmt2(r.avg)}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">{fmt2(r.avgTimesDays)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs leading-relaxed text-slate-500">
        Schnitt = Total ÷ gespielte Tage (nur Zahlenwerte). Schnitt × Tage = Schnitt mal alle
        eingetragenen Tage des Spielers, also gespielte Tage und Fehlzeiten. Der Rang richtet sich
        immer nach dem Total, gleiche Punktzahl ergibt gleichen Rang.
      </p>
    </div>
  );
}
