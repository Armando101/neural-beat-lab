export default function TabViewer({ scrollContainerRef, elementRef, hasScore }) {
  return (
    <div className="flex h-full min-h-0 flex-col rounded-lg border border-slate-800 bg-[#0e1420] p-2">
      <div ref={scrollContainerRef} className="min-h-0 flex-1 overflow-auto rounded-md">
        <div ref={elementRef} className="at-surface min-h-full" />
        {!hasScore && (
          <div className="flex h-64 items-center justify-center px-6 text-center text-sm text-slate-500">
            Carga un archivo Guitar Pro o MusicXML para ver la tablatura aquí.
          </div>
        )}
      </div>
    </div>
  );
}
