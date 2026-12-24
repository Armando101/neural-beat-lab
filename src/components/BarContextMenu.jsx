import { useEffect, useRef } from 'react';

export default function BarContextMenu({ menu, onToggleLineBreak, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const handlePointerDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', onClose, true);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', onClose, true);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      style={{ left: menu.x, top: menu.y }}
      className="fixed z-50 min-w-[220px] rounded-md border border-slate-700 bg-[#0d1220] py-1 shadow-lg"
    >
      <button
        type="button"
        onClick={() => {
          onToggleLineBreak(menu.barIndex);
          onClose();
        }}
        className="block w-full px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-slate-800"
      >
        {menu.hasLineBreak ? 'Quitar salto de línea aquí' : 'Insertar salto de línea aquí'}
      </button>
    </div>
  );
}
