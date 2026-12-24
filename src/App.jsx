import { useCallback, useEffect, useRef, useState } from 'react';
import { useAlphaTab } from './hooks/useAlphaTab';
import { useSoloVault } from './hooks/useSoloVault';
import Transport from './components/Transport';
import FretboardPanel from './components/FretboardPanel';
import TabViewer from './components/TabViewer';
import VaultView from './components/VaultView';
import AdminView from './components/AdminView';
import BarContextMenu from './components/BarContextMenu';
import { supabase, ADMIN_EMAIL } from './lib/supabaseClient';

const isAdminRoute = window.location.pathname === '/admin';

function getSoloIdFromPath(pathname) {
  const match = pathname.match(/^\/solo\/([^/]+)\/?$/);
  return match ? match[1] : null;
}

const FRETBOARD_VISIBLE_KEY = 'neuralbeat:showFretboard';

export default function App() {
  const at = useAlphaTab();
  const { solos, loading: vaultLoading, error: vaultError } = useSoloVault();

  const initialSoloId = getSoloIdFromPath(window.location.pathname);
  const [view, setView] = useState(initialSoloId ? 'player' : 'vault'); // 'vault' | 'player'
  const [pendingVaultId, setPendingVaultId] = useState(null);
  const [vaultErrors, setVaultErrors] = useState({});
  const [activeSolo, setActiveSolo] = useState(null);

  const [labelMode, setLabelMode] = useState('note');
  const [showFretboard, setShowFretboard] = useState(() => {
    try {
      return localStorage.getItem(FRETBOARD_VISIBLE_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [barContextMenu, setBarContextMenu] = useState(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const pendingSoloIdRef = useRef(initialSoloId);

  const tuning = at.score?.tracks?.[0]?.staves?.[0]?.tuning;
  const maxBar = at.score?.masterBars?.length ?? 1;
  const soloName = activeSolo?.titulo ?? at.score?.title ?? 'Solo';
  const hasMultipleTracks = (at.score?.tracks?.length ?? 0) > 1;

  useEffect(() => {
    try {
      localStorage.setItem(FRETBOARD_VISIBLE_KEY, String(showFretboard));
    } catch {
      // Storage unavailable (private mode, blocked, etc.) - just skip persisting.
    }
  }, [showFretboard]);

  // Shows the "Panel de administración" link only when the current browser
  // session is actually signed in as the admin account.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setIsAdminUser(data.session?.user?.email === ADMIN_EMAIL);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setIsAdminUser(newSession?.user?.email === ADMIN_EMAIL);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // Global spacebar shortcut: play/pause, unless the user is typing in a field.
  useEffect(() => {
    const handler = (e) => {
      if (e.code !== 'Space') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      at.playPause();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [at]);

  // The player view's container is `display:none` while the vault tab is
  // active, so alphaTab (created once, up front) lays out at zero width.
  // Re-trigger rendering once the container becomes visible again.
  useEffect(() => {
    if (view === 'player') {
      at.api.current?.render();
    }
  }, [view, at.api]);

  const goToVault = () => {
    at.stop();
    setView('vault');
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
  };

  const handleSelectVaultSolo = useCallback(
    async (entry) => {
      setPendingVaultId(entry.id);
      setVaultErrors((prev) => ({ ...prev, [entry.id]: undefined }));
      const result = await at.loadFromUrl(
        entry.archivo,
        `No se pudo cargar el solo "${entry.titulo}". Intenta de nuevo.`
      );
      setPendingVaultId(null);
      if (result.ok) {
        setActiveSolo(entry);
        setView('player');
        const soloPath = `/solo/${entry.id}`;
        if (window.location.pathname !== soloPath) {
          window.history.pushState({}, '', soloPath);
        }
      } else {
        setVaultErrors((prev) => ({ ...prev, [entry.id]: result.message }));
      }
    },
    [at]
  );

  // Gives every solo a persistent, shareable URL (/solo/<id>): deep-links
  // from the admin panel land here directly, and reloading or sharing the
  // link re-opens the same solo instead of bouncing through the vault.
  useEffect(() => {
    const pendingId = pendingSoloIdRef.current;
    if (!pendingId || solos.length === 0) return;
    pendingSoloIdRef.current = null;
    const entry = solos.find((s) => s.id === pendingId);
    if (entry) {
      handleSelectVaultSolo(entry);
    } else {
      window.history.replaceState({}, '', '/');
      setView('vault');
    }
  }, [solos, handleSelectVaultSolo]);

  // Keeps the back/forward browser buttons working now that each solo has
  // its own URL.
  useEffect(() => {
    const onPopState = () => {
      const soloId = getSoloIdFromPath(window.location.pathname);
      if (!soloId) {
        at.stop();
        setView('vault');
        return;
      }
      const entry = solos.find((s) => s.id === soloId);
      if (entry) handleSelectVaultSolo(entry);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [solos, handleSelectVaultSolo, at]);

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#0b0f17] text-slate-100">
        <AdminView />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0b0f17] text-slate-100">
      <div
        className={`flex shrink-0 flex-wrap items-center gap-3 border-b border-slate-800 bg-[#0d1220] px-4 py-2 ${
          view === 'player' ? 'mobile-landscape:hidden' : ''
        }`}
      >
        <button
          type="button"
          onClick={goToVault}
          className="text-sm font-bold tracking-wide text-slate-100 hover:text-amber-200"
        >
          NeuralBeat <span className="text-amber-400">Lab</span>
        </button>

        {view === 'player' && (
          <button
            type="button"
            onClick={goToVault}
            className="flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-amber-300"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            Bóveda de solos
          </button>
        )}

        {isAdminUser && (
          <a
            href="/admin"
            className="ml-auto flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
            </svg>
            Panel de administración
          </a>
        )}
      </div>

      {/*
        Both views stay mounted and are toggled with CSS (display: none)
        instead of being conditionally rendered. AlphaTabApi is created once
        and bound to the TabViewer's DOM node inside the player view below;
        unmounting that node when switching tabs would orphan the instance,
        so we hide it instead.
      */}
      <div className={`min-h-0 flex-1 ${view === 'vault' ? 'flex flex-col' : 'hidden'}`}>
        <VaultView
          entries={solos}
          loading={vaultLoading}
          error={vaultError}
          pendingId={pendingVaultId}
          errors={vaultErrors}
          onSelect={handleSelectVaultSolo}
          isAdminUser={isAdminUser}
        />
      </div>

      <div className={`flex-1 flex-col ${view === 'player' ? 'flex' : 'hidden'}`}>
          <header className="shrink-0 border-b border-slate-800 bg-[#0d1220] px-4 py-3 mobile-landscape:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-sm font-semibold text-slate-100">{soloName}</div>
              {activeSolo?.youtubeUrl && (
                <a
                  href={activeSolo.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.4 3.5 12 3.5 12 3.5s-7.4 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c2 .6 9.4.6 9.4.6s7.4 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6Z" />
                  </svg>
                  Ver en YouTube
                </a>
              )}
              {hasMultipleTracks && (
                <button
                  type="button"
                  onClick={at.toggleSoloGuitarOnly}
                  title="Esta pieza tiene varias pistas (guitarra, batería, bajo, etc.)"
                  className={`flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${
                    at.soloGuitarOnly
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                      : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  🎸 {at.soloGuitarOnly ? 'Solo guitarra' : 'Todas las pistas'}
                </button>
              )}
            </div>
            <div className="mt-3">
              <Transport
                playerState={at.playerState}
                isPlayerReady={at.isPlayerReady}
                onPlayPause={at.playPause}
                onStop={at.stop}
                playbackSpeed={at.playbackSpeed}
                speedBounds={at.speedBounds}
                onSetSpeed={at.setPlaybackSpeed}
                metronomeEnabled={at.metronomeEnabled}
                onToggleMetronome={at.toggleMetronome}
                countInEnabled={at.countInEnabled}
                onToggleCountIn={at.toggleCountIn}
                isLooping={at.isLooping}
                onToggleLoop={at.toggleLoop}
                loopRange={at.loopRange}
                onApplyLoopRange={at.applyLoopRange}
                maxBar={maxBar}
                barsPerRow={at.barsPerRow}
                onSetBarsPerRow={at.setBarsPerRow}
              />
            </div>
          </header>

          <main className="h-[55vh] min-h-[280px] overflow-hidden p-3 mobile-landscape:h-[100dvh] mobile-landscape:min-h-0 mobile-landscape:p-0">
            <TabViewer
              scrollContainerRef={at.scrollContainerRef}
              elementRef={at.elementRef}
              apiRef={at.api}
              hasScore={Boolean(at.score)}
              onBarContextMenu={setBarContextMenu}
            />
          </main>

          <section className="shrink-0 border-t border-slate-800 bg-[#0b0f17] px-4 py-3 mobile-landscape:hidden">
            <FretboardPanel
              tuning={tuning}
              noteMarkers={at.noteLife}
              onReleaseNote={at.releaseNoteLife}
              labelMode={labelMode}
              onSetLabelMode={setLabelMode}
              showFretboard={showFretboard}
              onToggleFretboard={() => setShowFretboard((v) => !v)}
            />
          </section>
      </div>

      {view === 'player' && (
        <div className="fixed inset-x-4 bottom-4 z-40 hidden items-center gap-2 rounded-full border border-slate-700 bg-[#0d1220]/95 p-2 shadow-lg backdrop-blur mobile:flex">
          <button
            type="button"
            onClick={at.playPause}
            disabled={!at.isPlayerReady}
            className="flex-1 rounded-full bg-amber-500 py-3 text-sm font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {at.playerState === 'playing' ? '⏸ Pausa' : '▶ Reproducir'}
          </button>
          <button
            type="button"
            onClick={at.stop}
            disabled={!at.isPlayerReady}
            className="shrink-0 rounded-full border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ⏹
          </button>
        </div>
      )}

      {barContextMenu && (
        <BarContextMenu
          menu={barContextMenu}
          onToggleLineBreak={at.toggleLineBreak}
          onClose={() => setBarContextMenu(null)}
        />
      )}
    </div>
  );
}
