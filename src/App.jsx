import { useEffect, useState } from 'react';
import { useAlphaTab } from './hooks/useAlphaTab';
import { useSoloVault } from './hooks/useSoloVault';
import Transport from './components/Transport';
import FretboardPanel from './components/FretboardPanel';
import TabViewer from './components/TabViewer';
import VaultView from './components/VaultView';
import AdminView from './components/AdminView';

const isAdminRoute = window.location.pathname === '/admin';

export default function App() {
  const at = useAlphaTab();
  const { solos, loading: vaultLoading, error: vaultError } = useSoloVault();

  const [view, setView] = useState('vault'); // 'vault' | 'player'
  const [pendingVaultId, setPendingVaultId] = useState(null);
  const [vaultErrors, setVaultErrors] = useState({});
  const [activeSolo, setActiveSolo] = useState(null);

  const [labelMode, setLabelMode] = useState('note');
  const [showFretboard, setShowFretboard] = useState(true);

  const tuning = at.score?.tracks?.[0]?.staves?.[0]?.tuning;
  const maxBar = at.score?.masterBars?.length ?? 1;
  const soloName = activeSolo?.titulo ?? at.score?.title ?? 'Solo';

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
  };

  const handleSelectVaultSolo = async (entry) => {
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
    } else {
      setVaultErrors((prev) => ({ ...prev, [entry.id]: result.message }));
    }
  };

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#0b0f17] text-slate-100">
        <AdminView />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0b0f17] text-slate-100 sm:h-screen">
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-slate-800 bg-[#0d1220] px-4 py-2">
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
        />
      </div>

      <div className={`flex-1 flex-col sm:min-h-0 ${view === 'player' ? 'flex' : 'hidden'}`}>
          <header className="shrink-0 border-b border-slate-800 bg-[#0d1220] px-4 py-3">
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
              />
            </div>
          </header>

          <main className="min-h-[50vh] flex-1 overflow-hidden p-3 sm:min-h-0">
            <TabViewer
              scrollContainerRef={at.scrollContainerRef}
              elementRef={at.elementRef}
              hasScore={Boolean(at.score)}
            />
          </main>

          <section className="shrink-0 border-t border-slate-800 bg-[#0b0f17] px-4 py-3">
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
    </div>
  );
}
