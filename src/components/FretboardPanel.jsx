import FretboardSVG from './FretboardSVG';

const LABEL_MODES = [
  { value: 'note', label: 'Nota' },
  { value: 'fret', label: 'Traste' },
];

export default function FretboardPanel({
  tuning,
  noteMarkers,
  onReleaseNote,
  labelMode,
  onSetLabelMode,
  showFretboard,
  onToggleFretboard,
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-md border border-slate-700 bg-slate-900 p-0.5">
          {LABEL_MODES.map((mode) => (
            <button
              key={mode.value}
              type="button"
              onClick={() => onSetLabelMode(mode.value)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                labelMode === mode.value ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      <FretboardSVG
        tuning={tuning}
        noteMarkers={noteMarkers}
        onReleaseNote={onReleaseNote}
        trailEnabled
        labelMode={labelMode}
        showFretboard={showFretboard}
        onToggleFretboard={onToggleFretboard}
      />
    </div>
  );
}
