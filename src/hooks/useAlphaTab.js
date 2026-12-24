import { useCallback, useEffect, useRef, useState } from 'react';
import * as alphaTab from '@coderline/alphatab';
import { barRangeToTicks, barDurationMs, tickToBarNumber } from '../lib/ticks';
import { markersFromBeat } from '../lib/noteCollect';

const SPEED_MIN = 0.3;
const SPEED_MAX = 1.2;

// Solos come pre-selected from the vault (one guitar part each), so the app
// always shows/plays the file's first track - no track picker needed.
const TRACK_INDEX = 0;

/**
 * Owns the AlphaTabApi lifecycle (create on mount, destroy on unmount - safe
 * under React StrictMode's mount/cleanup/mount dance) and exposes a small,
 * React-friendly surface for the rest of the app.
 */
export function useAlphaTab() {
  const elementRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const apiRef = useRef(null);

  // Ref mirroring state that event callbacks need to read without going
  // stale (callbacks are registered once, on api creation).
  const playbackSpeedRef = useRef(1);

  const [isApiReady, setIsApiReady] = useState(false);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [score, setScore] = useState(null);

  const [playerState, setPlayerState] = useState('paused');
  const [playbackSpeed, setPlaybackSpeedState] = useState(1);
  const [metronomeEnabled, setMetronomeEnabled] = useState(false);
  const [countInEnabled, setCountInEnabled] = useState(false);
  const [isLooping, setIsLoopingState] = useState(false);
  const [loopRange, setLoopRange] = useState(null); // { startBar, endBar } (1-based)
  const [barsPerRow, setBarsPerRowState] = useState(-1); // -1 = automático
  const [soloGuitarOnly, setSoloGuitarOnlyState] = useState(false);

  // Notes played on the track, keyed by "string-fret", each carrying a
  // `lifeId` that's bumped every time that position is replayed. The
  // fretboard renders one DOM node per (key, lifeId) pair and keys its
  // element on that pair, so a replay mounts a *new* element and the CSS fade
  // animation restarts from scratch instead of continuing a stale one.
  const [noteLife, setNoteLife] = useState([]);
  const noteLifeIdRef = useRef(0);

  const clearNoteLife = useCallback(() => setNoteLife([]), []);

  const upsertNoteLife = useCallback((markers, lifeMs) => {
    setNoteLife((prev) => {
      const map = new Map(prev.map((m) => [m.key, m]));
      for (const marker of markers) {
        const key = `${marker.string}-${marker.fret}`;
        noteLifeIdRef.current += 1;
        map.set(key, { ...marker, key, lifeId: noteLifeIdRef.current, lifeMs });
      }
      return Array.from(map.values());
    });
  }, []);

  /** Called by the fretboard when a marker's fade-out animation finishes. */
  const releaseNoteLife = useCallback((key, lifeId) => {
    setNoteLife((prev) => prev.filter((m) => !(m.key === key && m.lifeId === lifeId)));
  }, []);

  // --- lifecycle --------------------------------------------------------
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;

    const api = new alphaTab.AlphaTabApi(element, {
      core: {
        fontDirectory: `${import.meta.env.BASE_URL}font/`,
      },
      display: {
        // Stretches a sparse last row (e.g. just 2 bars) to fill the full
        // width instead of leaving blank space on the right.
        lastSystemFillThreshold: 0,
      },
      player: {
        playerMode: alphaTab.PlayerMode.EnabledSynthesizer,
        soundFont: `${import.meta.env.BASE_URL}soundfont/sonivox.sf2`,
        scrollElement: scrollContainerRef.current ?? undefined,
        enableCursor: true,
        enableAnimatedBeatCursor: true,
        enablePlaybackRangeSelection: true,
        scrollMode: alphaTab.ScrollMode.Continuous,
      },
    });
    apiRef.current = api;
    setIsApiReady(true);

    // iOS mutes Web Audio by default when the hardware silent switch is on,
    // which otherwise makes playback look like it's working (cursor moves)
    // while producing zero sound. This tells Safari to play audio
    // regardless of that switch, like a music app would (Safari 17+; no-op
    // elsewhere).
    try {
      if ('audioSession' in navigator) {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // Not supported in this browser - ignore.
    }

    const offScoreLoaded = api.scoreLoaded.on((loadedScore) => {
      setScore(loadedScore);
      setLoadError(null);
      setIsLoopingState(false);
      setLoopRange({ startBar: 1, endBar: loadedScore.masterBars.length });
      api.playbackRange = null;
      api.isLooping = false;
      setSoloGuitarOnlyState(false);
      clearNoteLife();

      // Default to a new line right after a plain "double bar" (section
      // end), same as Guitar Pro - but not after a repeat-end bar or the
      // very last bar, which have nothing to break into. The user can still
      // remove any of these via the bar's right-click menu.
      const track = loadedScore.tracks[TRACK_INDEX];
      if (track) {
        for (const masterBar of loadedScore.masterBars) {
          if (
            masterBar.isDoubleBar &&
            !masterBar.isRepeatEnd &&
            masterBar.index < loadedScore.masterBars.length - 1
          ) {
            track.addLineBreaks(masterBar.index + 1);
          }
        }
      }
    });

    const offPlayerReady = api.playerReady.on(() => setIsPlayerReady(true));

    const offPlayerStateChanged = api.playerStateChanged.on((args) => {
      setPlayerState(args.state === alphaTab.synth.PlayerState.Playing ? 'playing' : 'paused');
      if (args.stopped) {
        clearNoteLife();
      }
    });

    const offPlayedBeatChanged = api.playedBeatChanged.on((beat) => {
      if (beat.voice.bar.staff.track.index !== TRACK_INDEX) return;
      const markers = markersFromBeat(beat);
      if (markers.length === 0) return;
      const lifeMs = barDurationMs(api.score, beat.voice.bar.masterBar, playbackSpeedRef.current);
      upsertNoteLife(markers, lifeMs);
    });

    const offPlaybackRangeChanged = api.playbackRangeChanged.on((args) => {
      const range = args.playbackRange;
      if (!range) return;
      const currentScore = api.score;
      if (!currentScore) return;
      setLoopRange({
        startBar: tickToBarNumber(currentScore, range.startTick),
        // endTick is exclusive (the tick right after the last included bar),
        // so look up the bar number just before it to display the right bar.
        endBar: tickToBarNumber(currentScore, Math.max(range.startTick, range.endTick - 1)),
      });
    });

    const offError = api.error.on((error) => {
      console.error('[alphaTab]', error);
      setLoadError(error?.message ?? 'No se pudo procesar el archivo.');
    });

    return () => {
      offScoreLoaded();
      offPlayerReady();
      offPlayerStateChanged();
      offPlayedBeatChanged();
      offPlaybackRangeChanged();
      offError();
      api.destroy();
      apiRef.current = null;
      setIsApiReady(false);
      setIsPlayerReady(false);
    };
  }, [clearNoteLife, upsertNoteLife]);

  // --- loading ------------------------------------------------------------
  const loadData = useCallback((data) => {
    const api = apiRef.current;
    if (!api) return;
    setLoadError(null);
    api.load(data);
  }, []);

  /**
   * Fetches a .gp/.gpx/.musicxml file served from the app itself (public/)
   * and loads it. Returns {ok, message} rather than relying on the (async)
   * loadError state, so callers (e.g. the solo vault) can react to failures
   * synchronously without racing React state updates.
   */
  const loadFromUrl = useCallback(
    async (url, missingMessage) => {
      try {
        const res = await fetch(url);
        // Static hosts (and Vite's own dev server) often fall back to serving
        // index.html with a 200 for unknown paths, so a successful status
        // alone doesn't mean the file actually exists.
        const contentType = res.headers.get('content-type') ?? '';
        if (!res.ok || contentType.includes('text/html')) throw new Error('missing-file');
        const buffer = await res.arrayBuffer();
        loadData(new Uint8Array(buffer));
        return { ok: true };
      } catch {
        const message = missingMessage ?? `No se pudo cargar el archivo (${url}).`;
        setLoadError(message);
        return { ok: false, message };
      }
    },
    [loadData]
  );

  // --- transport ------------------------------------------------------------
  const play = useCallback(() => apiRef.current?.play(), []);
  const pause = useCallback(() => apiRef.current?.pause(), []);
  const stop = useCallback(() => apiRef.current?.stop(), []);
  const playPause = useCallback(() => apiRef.current?.playPause(), []);

  const setPlaybackSpeed = useCallback((value) => {
    const clamped = Math.min(SPEED_MAX, Math.max(SPEED_MIN, value));
    const api = apiRef.current;
    if (api) api.playbackSpeed = clamped;
    playbackSpeedRef.current = clamped;
    setPlaybackSpeedState(clamped);
  }, []);

  const toggleMetronome = useCallback(() => {
    const api = apiRef.current;
    setMetronomeEnabled((prev) => {
      const next = !prev;
      if (api) api.metronomeVolume = next ? 1 : 0;
      return next;
    });
  }, []);

  const toggleCountIn = useCallback(() => {
    const api = apiRef.current;
    setCountInEnabled((prev) => {
      const next = !prev;
      if (api) api.countInVolume = next ? 1 : 0;
      return next;
    });
  }, []);

  // --- looping ------------------------------------------------------------
  const applyLoopRange = useCallback(
    (startBar, endBar) => {
      const api = apiRef.current;
      if (!api || !api.score) return;
      const { startTick, endTick, startBar: clampedStart, endBar: clampedEnd } = barRangeToTicks(
        api.score,
        startBar,
        endBar
      );
      api.playbackRange = { startTick, endTick };
      setLoopRange({ startBar: clampedStart, endBar: clampedEnd });
    },
    []
  );

  const setIsLooping = useCallback(
    (value) => {
      const api = apiRef.current;
      if (api) api.isLooping = value;
      setIsLoopingState(value);
    },
    []
  );

  const toggleLoop = useCallback(() => setIsLooping(!isLooping), [isLooping, setIsLooping]);

  // --- layout ------------------------------------------------------------
  const setBarsPerRow = useCallback((n) => {
    const api = apiRef.current;
    if (!api) return;
    api.settings.display.barsPerRow = n;
    api.updateSettings();
    api.render();
    setBarsPerRowState(n);
  }, []);

  /**
   * For multi-track files (guitar + backing instruments), toggles between
   * hearing only the guitar track and hearing everything together.
   */
  const toggleSoloGuitarOnly = useCallback(() => {
    const api = apiRef.current;
    const track = api?.score?.tracks?.[TRACK_INDEX];
    if (!track) return;
    setSoloGuitarOnlyState((prev) => {
      const next = !prev;
      api.changeTrackSolo([track], next);
      return next;
    });
  }, []);

  /** Forces (or removes) a manual line break right before the given bar. */
  const toggleLineBreak = useCallback((barIndex) => {
    const api = apiRef.current;
    const track = api?.score?.tracks?.[TRACK_INDEX];
    if (!track) return;
    if (track.lineBreaks?.has(barIndex)) {
      track.lineBreaks.delete(barIndex);
    } else {
      track.addLineBreaks(barIndex);
    }
    api.render();
  }, []);

  return {
    elementRef,
    scrollContainerRef,
    api: apiRef,
    isApiReady,
    isPlayerReady,
    loadError,
    score,
    playerState,
    playbackSpeed,
    metronomeEnabled,
    countInEnabled,
    isLooping,
    loopRange,
    noteLife,
    releaseNoteLife,
    barsPerRow,
    soloGuitarOnly,
    speedBounds: { min: SPEED_MIN, max: SPEED_MAX },
    loadFromUrl,
    play,
    pause,
    stop,
    playPause,
    setPlaybackSpeed,
    toggleMetronome,
    toggleCountIn,
    applyLoopRange,
    setIsLooping,
    toggleLoop,
    setBarsPerRow,
    toggleLineBreak,
    toggleSoloGuitarOnly,
  };
}
