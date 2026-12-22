import { useEffect, useRef } from 'react';

/** Horizontal scrollbare Tab-Leiste (auf dem Smartphone wischbar). */
export default function Tabs({ tabs, active, onChange }) {
  const refs = useRef({});

  // Aktiven Tab in den sichtbaren Bereich scrollen
  useEffect(() => {
    refs.current[active]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [active]);

  return (
    <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur" aria-label="Bereiche">
      <div className="no-scrollbar mx-auto flex max-w-3xl overflow-x-auto px-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = t.id === active;
          return (
            <button
              key={t.id}
              ref={(el) => (refs.current[t.id] = el)}
              type="button"
              onClick={() => onChange(t.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition ${
                isActive
                  ? 'border-emerald-700 text-emerald-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
