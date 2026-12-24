import { noteName } from '../lib/noteTheory';

const FRETS = 22;
const FRET_MARKERS = new Set([3, 5, 7, 9, 12, 15, 17, 19, 21]);
const DOUBLE_DOT_FRETS = new Set([12]);

const NUT_WIDTH = 26;
const FRET_WIDTH = 46;
const ROW_HEIGHT = 30;
const PAD_X = 46;
const PAD_Y = 16;
const MARKER_R = 11;
const RING_COLOR = '#475569';

// With the trail ("huella de la frase") off, notes still flash on attack but
// vanish almost immediately instead of lingering for a full bar.
const FLASH_FADE_MS = 280;

function fretCenterX(fret) {
  return fret === 0 ? NUT_WIDTH / 2 : NUT_WIDTH + (fret - 0.5) * FRET_WIDTH;
}

function rowFromString(stringNumber, numStrings) {
  return numStrings - stringNumber; // 0 = top (alphaTab: 1 = lowest/bottom string)
}

// SVG <text> can only contain plain text (no nested HTML elements like <span>),
// so this returns a string rather than JSX.
function markerLabelText(mode, marker) {
  return mode === 'fret' ? String(marker.fret) : noteName(marker.realValue);
}

export default function FretboardSVG({
  tuning,
  noteMarkers,
  onReleaseNote,
  trailEnabled,
  labelMode,
  showFretboard,
  onToggleFretboard,
}) {
  const numStrings = tuning?.length || 6;
  const width = PAD_X * 2 + NUT_WIDTH + FRETS * FRET_WIDTH;
  const height = PAD_Y * 2 + (numStrings - 1) * ROW_HEIGHT;

  const rowY = (row) => PAD_Y + row * ROW_HEIGHT;

  const renderMarker = (marker) => {
    const row = rowFromString(marker.string, numStrings);
    const cx = PAD_X + fretCenterX(marker.fret);
    const cy = rowY(row);
    // The circle's fill animates blue -> white -> transparent via the
    // `nbl-note-fade` keyframes (see index.css), driven by `color` + opacity
    // on this <g> (fill="currentColor"). Its natural lifetime is one bar at
    // the current tempo/speed; with the trail off it's just a quick flash.
    const fadeDurationMs = trailEnabled ? marker.lifeMs : FLASH_FADE_MS;

    return (
      <g
        key={`${marker.key}:${marker.lifeId}`}
        className="nbl-note-marker"
        style={{ animationDuration: `${fadeDurationMs}ms` }}
        onAnimationEnd={() => onReleaseNote(marker.key, marker.lifeId)}
      >
        <circle cx={cx} cy={cy} r={MARKER_R} fill="currentColor" stroke={RING_COLOR} strokeWidth={1.5} />
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={10}
          fontWeight={700}
          fill="#0b1220"
          fontFamily="ui-sans-serif, system-ui"
        >
          {markerLabelText(labelMode, marker)}
        </text>
        {marker.hasBend && (
          <text x={cx} y={cy - MARKER_R - 6} textAnchor="middle" fontSize={12} fill="#f59e0b" fontWeight={700}>
            ↑
          </text>
        )}
        {marker.hasSlide && (
          <text x={cx + MARKER_R + 2} y={cy + 3} fontSize={10} fill="#60a5fa" fontWeight={700}>
            ⟋
          </text>
        )}
        {marker.hasHammer && (
          <circle cx={cx - MARKER_R - 3} cy={cy - MARKER_R - 1} r={5} fill="none" stroke="#a78bfa" strokeWidth={1.5} />
        )}
      </g>
    );
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0e1420] p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Diapasón</span>
        <button
          type="button"
          onClick={onToggleFretboard}
          className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-md shadow-amber-500/30 hover:bg-amber-400"
        >
          {showFretboard ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 3l18 18" />
              <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c5 0 9 4 10 8-.3 1.1-.9 2.2-1.7 3.2M6.6 6.6C4.6 7.9 3.1 9.8 2 12c1 4 5 8 10 8 1.1 0 2.1-.2 3.1-.5" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
          {showFretboard ? 'Ocultar mástil' : 'Mostrar mástil'}
        </button>
      </div>
      {showFretboard && (
        <div className="overflow-x-auto">
          <svg width={width} height={height} className="block">
            <rect x={0} y={0} width={width} height={height} fill="#111827" rx={6} />

            {/* nut */}
            <rect x={PAD_X} y={PAD_Y - 6} width={NUT_WIDTH} height={height - PAD_Y * 2 + 12} fill="#e5e7eb" />

            {/* fret lines */}
            {Array.from({ length: FRETS + 1 }, (_, i) => (
              <line
                key={`fret-${i}`}
                x1={PAD_X + NUT_WIDTH + i * FRET_WIDTH}
                x2={PAD_X + NUT_WIDTH + i * FRET_WIDTH}
                y1={PAD_Y - 6}
                y2={height - PAD_Y + 6}
                stroke="#475569"
                strokeWidth={i === 0 ? 0 : 1}
              />
            ))}

            {/* strings: row 0 (top) is thinnest */}
            {Array.from({ length: numStrings }, (_, row) => (
              <line
                key={`string-${row}`}
                x1={PAD_X}
                x2={width - PAD_X}
                y1={rowY(row)}
                y2={rowY(row)}
                stroke="#cbd5e1"
                strokeWidth={1 + (row / Math.max(1, numStrings - 1)) * 2.2}
              />
            ))}

            {/* fret position markers */}
            {Array.from(FRET_MARKERS).map((fret) =>
              DOUBLE_DOT_FRETS.has(fret) ? (
                <g key={`mark-${fret}`}>
                  <circle cx={PAD_X + fretCenterX(fret)} cy={height - PAD_Y / 2 + 2} r={3} fill="#475569" />
                  <circle cx={PAD_X + fretCenterX(fret)} cy={PAD_Y / 2 - 2} r={3} fill="#475569" />
                </g>
              ) : (
                <circle
                  key={`mark-${fret}`}
                  cx={PAD_X + fretCenterX(fret)}
                  cy={height - PAD_Y / 2 + 2}
                  r={3}
                  fill="#475569"
                />
              )
            )}

            {/* fret numbers */}
            {Array.from(FRET_MARKERS).map((fret) => (
              <text
                key={`num-${fret}`}
                x={PAD_X + fretCenterX(fret)}
                y={height - 2}
                textAnchor="middle"
                fontSize={10}
                fill="#64748b"
              >
                {fret}
              </text>
            ))}

            {/* open string tuning labels */}
            {tuning?.map((pitch, idx) => (
              <text
                key={`tuning-${idx}`}
                x={PAD_X - 10}
                y={rowY(idx)}
                textAnchor="end"
                dominantBaseline="central"
                fontSize={10}
                fill="#64748b"
              >
                {noteName(pitch)}
              </text>
            ))}

            {noteMarkers.map(renderMarker)}
          </svg>
        </div>
      )}
    </div>
  );
}
