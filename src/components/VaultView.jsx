import { useState } from 'react';

const LEVELS = ['Principiante', 'Intermedio', 'Avanzado'];

const LEVEL_STYLES = {
  Principiante: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300',
  Intermedio: 'border-amber-500/50 bg-amber-500/10 text-amber-300',
  Avanzado: 'border-rose-500/50 bg-rose-500/10 text-rose-300',
};

const LEVEL_DOT_COLOR = {
  Principiante: 'bg-emerald-400',
  Intermedio: 'bg-amber-400',
  Avanzado: 'bg-rose-400',
};

const COVER_GRADIENTS = {
  Principiante: 'from-emerald-400 to-emerald-900',
  Intermedio: 'from-amber-500 to-amber-900',
  Avanzado: 'from-rose-500 to-rose-950',
};
const DEFAULT_COVER_GRADIENT = 'from-slate-500 to-slate-800';

function SoloCard({ entry, isPending, error, onSelect, isAdminUser }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-slate-800 bg-slate-900/40">
      <div
        className={`relative flex h-24 flex-col justify-end bg-gradient-to-br p-4 ${
          COVER_GRADIENTS[entry.nivel] ?? DEFAULT_COVER_GRADIENT
        }`}
      >
        {isAdminUser && (
          <a
            href={`/admin?edit=${entry.id}`}
            title="Editar este solo"
            className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-md bg-black/30 text-white/80 hover:bg-black/50 hover:text-white"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </a>
        )}
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="2"
          className="absolute left-3 top-3"
        >
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
        <h3 className="text-sm font-bold text-white">{entry.titulo}</h3>
        {entry.artista && <p className="text-xs text-white/80">{entry.artista}</p>}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {(entry.nivel || entry.tonalidad || entry.estilo || entry.cancionCompleta) && (
          <div className="flex flex-wrap gap-1.5">
            {entry.cancionCompleta && (
              <span className="rounded-full border border-indigo-500/50 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                Canción completa
              </span>
            )}
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                LEVEL_STYLES[entry.nivel] ?? 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              {entry.nivel ?? 'Sin clasificar'}
            </span>
            {entry.tonalidad && (
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                {entry.tonalidad}
              </span>
            )}
            {entry.estilo && (
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                {entry.estilo}
              </span>
            )}
          </div>
        )}

        {entry.descripcion && <p className="text-xs leading-relaxed text-slate-400">{entry.descripcion}</p>}

        <button
          type="button"
          onClick={() => onSelect(entry)}
          disabled={isPending}
          className="mt-auto rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? 'Cargando…' : 'Practicar este solo'}
        </button>

        {error && (
          <p className="text-[11px] leading-relaxed text-rose-400">
            {error}{' '}
            <button type="button" onClick={() => onSelect(entry)} className="underline hover:text-rose-300">
              Reintentar
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

export default function VaultView({ entries, loading, error, pendingId, errors, onSelect, isAdminUser }) {
  const [levelFilter, setLevelFilter] = useState('Todos');
  const [search, setSearch] = useState('');

  const query = search.trim().toLowerCase();
  const visibleEntries = entries.filter((e) => {
    const matchesLevel = levelFilter === 'Todos' || e.nivel === levelFilter;
    const matchesQuery =
      !query ||
      e.titulo.toLowerCase().includes(query) ||
      (e.artista && e.artista.toLowerCase().includes(query));
    return matchesLevel && matchesQuery;
  });

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-auto p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-slate-100">Bóveda de solos</h2>
        <p className="text-sm text-slate-400">
          Elige un solo para abrirlo directamente en el reproductor con tablatura y diapasón.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Cargando bóveda…</p>
      ) : error ? (
        <p className="text-sm text-rose-400">No se pudo cargar la bóveda: {error}</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-slate-500">Todavía no hay solos cargados en la bóveda.</p>
      ) : (
        <>
          <div className="relative shrink-0">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por solo o banda…"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex shrink-0 items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setLevelFilter('Todos')}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                levelFilter === 'Todos' ? 'bg-amber-500 text-slate-950' : 'border border-slate-700 text-slate-300'
              }`}
            >
              Todos
            </button>
            {LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setLevelFilter(level)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                  levelFilter === level
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-700 text-slate-300'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${LEVEL_DOT_COLOR[level]}`} />
                {level}
              </button>
            ))}
          </div>

          {visibleEntries.length === 0 ? (
            <p className="text-sm text-slate-500">Ningún solo coincide con esa búsqueda.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEntries.map((entry) => (
                <SoloCard
                  key={entry.id}
                  entry={entry}
                  isPending={pendingId === entry.id}
                  error={errors[entry.id]}
                  onSelect={onSelect}
                  isAdminUser={isAdminUser}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
