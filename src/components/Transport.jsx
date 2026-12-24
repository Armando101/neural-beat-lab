const SPEED_PRESETS = [0.5, 0.65, 0.75, 0.85, 1];
const BARS_PER_ROW_PRESETS = [-1, 1, 2, 3, 4];

function ToggleButton({ active, onClick, children, title, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
        active ? 'border-amber-400 bg-amber-400/20 text-amber-200' : 'border-slate-700 text-slate-300 hover:bg-slate-800'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function GroupLabel({ children }) {
  return (
    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{children}</span>
  );
}

export default function Transport({
  playerState,
  isPlayerReady,
  onPlayPause,
  onStop,
  playbackSpeed,
  speedBounds,
  onSetSpeed,
  metronomeEnabled,
  onToggleMetronome,
  countInEnabled,
  onToggleCountIn,
  isLooping,
  onToggleLoop,
  loopRange,
  onApplyLoopRange,
  maxBar,
  barsPerRow,
  onSetBarsPerRow,
}) {
  // Controlled directly by loopRange (which also updates from alphaTab's own
  // drag-to-select on the score), no local copy to keep in sync.
  const startBar = loopRange?.startBar ?? 1;
  const endBar = loopRange?.endBar ?? maxBar ?? 1;

  const commitRange = (nextStart, nextEnd) => {
    onApplyLoopRange(nextStart, nextEnd);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      {/* Reproducción - hidden on mobile, where the floating sticky bar at
          the bottom of the screen takes over play/pause/stop instead. */}
      <div className="mobile:hidden flex flex-col gap-1.5">
        <GroupLabel>Reproducción</GroupLabel>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPlayPause}
            disabled={!isPlayerReady}
            className="flex-1 rounded-md bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
            title="Reproducir / Pausar (barra espaciadora)"
          >
            {playerState === 'playing' ? '⏸ Pausa' : '▶ Reproducir'}
          </button>
          <button
            type="button"
            onClick={onStop}
            disabled={!isPlayerReady}
            className="shrink-0 rounded-md border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ⏹ Stop
          </button>
          {!isPlayerReady && <span className="hidden text-xs text-slate-500 sm:inline">Cargando…</span>}
        </div>
      </div>

      {/* Velocidad */}
      <div className="flex flex-col gap-1.5">
        <GroupLabel>Velocidad</GroupLabel>
        <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible">
          {SPEED_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onSetSpeed(preset)}
              className={`shrink-0 rounded-md border px-2 py-1.5 text-xs font-medium ${
                Math.abs(playbackSpeed - preset) < 0.001
                  ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                  : 'border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {Math.round(preset * 100)}%
            </button>
          ))}
          <input
            type="range"
            min={speedBounds.min}
            max={speedBounds.max}
            step={0.01}
            value={playbackSpeed}
            onChange={(e) => onSetSpeed(Number(e.target.value))}
            className="hidden w-28 shrink-0 accent-amber-500 sm:block"
            title={`Velocidad fina: ${Math.round(playbackSpeed * 100)}%`}
          />
          <span className="hidden w-10 shrink-0 text-right text-xs text-slate-400 sm:inline">
            {Math.round(playbackSpeed * 100)}%
          </span>
        </div>
      </div>

      {/* Vista */}
      <div className="flex flex-col gap-1.5">
        <GroupLabel>Compases por línea</GroupLabel>
        <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible">
          {BARS_PER_ROW_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onSetBarsPerRow(preset)}
              className={`shrink-0 rounded-md border px-2 py-1.5 text-xs font-medium ${
                barsPerRow === preset
                  ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                  : 'border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {preset === -1 ? 'Auto' : preset}
            </button>
          ))}
        </div>
      </div>

      {/* Práctica */}
      <div className="flex flex-col gap-1.5">
        <GroupLabel>Práctica</GroupLabel>
        <div className="flex items-center gap-1.5">
          <ToggleButton active={metronomeEnabled} onClick={onToggleMetronome} title="Metrónomo" className="flex-1 sm:flex-none">
            🥁 Metrónomo
          </ToggleButton>
          <ToggleButton active={countInEnabled} onClick={onToggleCountIn} title="Conteo inicial" className="flex-1 sm:flex-none">
            ⏱ Conteo
          </ToggleButton>
        </div>
      </div>

      {/* Bucle */}
      <div className="flex flex-col gap-1.5">
        <GroupLabel>Bucle</GroupLabel>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-400">Compás</span>
          <input
            type="number"
            min={1}
            max={maxBar}
            value={startBar}
            onChange={(e) => commitRange(Number(e.target.value), endBar)}
            className="w-14 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200"
          />
          <span className="text-xs text-slate-500">a</span>
          <input
            type="number"
            min={1}
            max={maxBar}
            value={endBar}
            onChange={(e) => commitRange(startBar, Number(e.target.value))}
            className="w-14 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200"
          />
          <ToggleButton active={isLooping} onClick={onToggleLoop} title="Activar / desactivar bucle" className="flex-1 sm:flex-none">
            🔁 Bucle
          </ToggleButton>
        </div>
      </div>
    </div>
  );
}
