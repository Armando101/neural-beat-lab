export default function TabViewer({ scrollContainerRef, elementRef, apiRef, hasScore, onBarContextMenu }) {
  const handleContextMenu = (e) => {
    const api = apiRef?.current;
    const element = elementRef.current;
    if (!api?.boundsLookup || !element || !onBarContextMenu) return;

    const rect = element.getBoundingClientRect();
    const beat = api.boundsLookup.getBeatAtPos(e.clientX - rect.left, e.clientY - rect.top);
    if (!beat) return;

    e.preventDefault();
    const barIndex = beat.voice.bar.index;
    const track = api.score.tracks[0];
    onBarContextMenu({
      barIndex,
      hasLineBreak: track.lineBreaks?.has(barIndex) ?? false,
      x: e.clientX,
      y: e.clientY,
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col rounded-lg border border-slate-800 bg-[#0e1420] p-2">
      <div ref={scrollContainerRef} className="min-h-0 flex-1 overflow-auto rounded-md">
        <div ref={elementRef} className="at-surface min-h-full" onContextMenu={handleContextMenu} />
        {!hasScore && (
          <div className="flex h-64 items-center justify-center px-6 text-center text-sm text-slate-500">
            Carga un archivo Guitar Pro o MusicXML para ver la tablatura aquí.
          </div>
        )}
      </div>
    </div>
  );
}
