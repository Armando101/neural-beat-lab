import { useEffect, useState } from 'react';
import { supabase, SOLOS_BUCKET, ADMIN_EMAIL } from '../lib/supabaseClient';

const NIVELES = ['Principiante', 'Intermedio', 'Avanzado'];

// Supabase Storage object keys reject non-ASCII characters (accents, ñ,
// etc.), so strip diacritics and swap anything else unsafe for a hyphen
// before using the original filename as part of the storage path.
function sanitizeFilename(name) {
  const normalized = name.normalize('NFD').replace(/[̀-ͯ]/g, '');
  return normalized.replace(/[^a-zA-Z0-9._-]/g, '-');
}
const EMPTY_FORM = {
  titulo: '',
  artista: '',
  tonalidad: '',
  nivel: '',
  estilo: '',
  descripcion: '',
  youtube_url: '',
  cancion_completa: false,
};

const TOAST_VISIBLE_MS = 3500;
const TOAST_EXIT_MS = 300;

function Toast({ message, type = 'success', onDone }) {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const showTimer = setTimeout(() => setVisible(true), 10);
    const hideTimer = setTimeout(() => setLeaving(true), TOAST_VISIBLE_MS);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    if (!leaving) return undefined;
    const removeTimer = setTimeout(onDone, TOAST_EXIT_MS);
    return () => clearTimeout(removeTimer);
  }, [leaving, onDone]);

  const colors =
    type === 'error' ? 'border-rose-900/60 bg-rose-950/95 text-rose-200' : 'border-emerald-900/60 bg-emerald-950/95 text-emerald-200';

  return (
    <div
      className={`pointer-events-auto rounded-lg border ${colors} px-4 py-3 text-sm font-medium shadow-lg transition-all duration-300 ease-out ${
        visible && !leaving ? 'translate-x-0 opacity-100' : 'translate-x-6 opacity-0'
      }`}
    >
      {message}
    </div>
  );
}

function ToastContainer({ toasts, onExpire }) {
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex flex-col gap-2">
      {toasts.map((t) => (
        <Toast key={t.id} message={t.message} type={t.type} onDone={() => onExpire(t.id)} />
      ))}
    </div>
  );
}

function LogoBadge({ size = 52, iconSize = 26 }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-700 shadow-[0_8px_24px_-8px_rgba(245,158,11,0.5)]"
    >
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="#0b0f17" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    </div>
  );
}

function FieldIcon({ children }) {
  return <span className="shrink-0 text-slate-500">{children}</span>;
}

function Switch({ checked, onChange, label }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-300">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-amber-500' : 'bg-slate-700'}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-[22px]' : 'translate-x-0.5'
          }`}
        />
      </button>
      {label}
    </label>
  );
}

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setIsSubmitting(false);
    if (signInError) setError(signInError.message);
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center p-8"
      style={{ background: 'radial-gradient(120% 120% at 50% -10%, rgba(245,158,11,0.10) 0%, rgba(11,15,23,0) 55%), #0b0f17' }}
    >
      <div className="flex w-full max-w-[360px] flex-col gap-6">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <LogoBadge />
          <div>
            <h1 className="text-[22px] font-extrabold tracking-tight text-slate-100">Panel de administración</h1>
            <p className="mt-1.5 text-[13.5px] text-slate-500">NeuralBeat Lab &middot; acceso solo para el admin</p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#0d1220] p-7 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)]"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold tracking-wide text-slate-400">Email</label>
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#0b0f17] px-3.5 py-2.5 transition-colors focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-400/15">
              <FieldIcon>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 6l-10 7L2 6" />
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                </svg>
              </FieldIcon>
              <input
                type="email"
                required
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border-none bg-transparent text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold tracking-wide text-slate-400">Contraseña</label>
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#0b0f17] px-3.5 py-2.5 transition-colors focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-400/15">
              <FieldIcon>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </FieldIcon>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border-none bg-transparent text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-amber-500 py-3 text-sm font-bold text-[#1c1206] transition-colors hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? 'Ingresando…' : 'Ingresar'}
            {!isSubmitting && (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-slate-600">Solo tú tienes acceso a esta cuenta.</p>
      </div>
    </div>
  );
}

function NotAdmin({ email }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0b0f17] p-8 text-center">
      <LogoBadge size={44} iconSize={22} />
      <p className="max-w-xs text-sm text-slate-300">
        La cuenta <span className="font-semibold text-slate-100">{email}</span> no tiene permisos de administrador.
      </p>
      <button
        type="button"
        onClick={() => supabase.auth.signOut()}
        className="rounded-lg border border-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
      >
        Cerrar sesión
      </button>
    </div>
  );
}

function UploadForm({ onUploaded, onToast }) {
  const [file, setFile] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const setField = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Selecciona un archivo .gp primero.');
      return;
    }
    setIsSubmitting(true);
    setError(null);

    const storagePath = `${Date.now()}_${sanitizeFilename(file.name)}`;
    const { error: uploadError } = await supabase.storage.from(SOLOS_BUCKET).upload(storagePath, file);
    if (uploadError) {
      setIsSubmitting(false);
      setError(uploadError.message);
      return;
    }

    const { data: inserted, error: insertError } = await supabase
      .from('solos')
      .insert({
        storage_path: storagePath,
        titulo: form.titulo.trim(),
        artista: form.artista.trim() || null,
        tonalidad: form.tonalidad.trim() || null,
        nivel: form.nivel || null,
        estilo: form.estilo.trim() || null,
        descripcion: form.descripcion.trim() || null,
        youtube_url: form.youtube_url.trim() || null,
        cancion_completa: form.cancion_completa,
      })
      .select('id')
      .single();

    setIsSubmitting(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }

    onToast(`"${form.titulo}" se agregó a la bóveda.`);
    setForm(EMPTY_FORM);
    setFile(null);
    e.target.reset();
    onUploaded(inserted?.id);
  };

  const fieldClass =
    'flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#0b0f17] px-3.5 py-2.5 transition-colors focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-400/15';
  const inputClass = 'w-full border-none bg-transparent text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none';
  const labelClass = 'text-xs font-semibold tracking-wide text-slate-400';

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#0d1220] p-6"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400/10">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </div>
        <h2 className="text-[15px] font-bold text-slate-100">Agregar solo</h2>
      </div>

      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-[1.5px] border-dashed border-slate-700 p-6 text-center transition-colors hover:border-amber-400 hover:bg-amber-400/5">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <path d="M17 8l-5-5-5 5" />
          <path d="M12 3v12" />
        </svg>
        {file ? (
          <span className="text-[13.5px] font-semibold text-amber-300">{file.name}</span>
        ) : (
          <>
            <span className="text-[13.5px] font-semibold text-slate-300">Arrastra tu archivo .gp aquí</span>
            <span className="text-xs text-slate-500">o haz click para elegirlo &middot; .gp, .gp3, .gp4, .gp5, .gpx</span>
          </>
        )}
        <input
          type="file"
          accept=".gp,.gp3,.gp4,.gp5,.gpx,.xml,.musicxml"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="hidden"
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <label className={labelClass}>Título</label>
        <div className={fieldClass}>
          <input
            type="text"
            required
            placeholder="Nombre del solo"
            value={form.titulo}
            onChange={setField('titulo')}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Artista</label>
          <div className={fieldClass}>
            <input type="text" placeholder="Artista" value={form.artista} onChange={setField('artista')} className={inputClass} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Tonalidad</label>
          <div className={fieldClass}>
            <input type="text" placeholder="Ej. Mi menor" value={form.tonalidad} onChange={setField('tonalidad')} className={inputClass} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Nivel</label>
          <div className={fieldClass}>
            <select value={form.nivel} onChange={setField('nivel')} className={inputClass}>
              <option value="">Nivel…</option>
              {NIVELES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Estilo</label>
          <div className={fieldClass}>
            <input type="text" placeholder="Ej. Hard Rock" value={form.estilo} onChange={setField('estilo')} className={inputClass} />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={labelClass}>Descripción</label>
        <div className={fieldClass}>
          <textarea
            placeholder="Una línea sobre el solo"
            value={form.descripcion}
            onChange={setField('descripcion')}
            rows={2}
            className={`${inputClass} resize-none`}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={labelClass}>Link de YouTube (opcional)</label>
        <div className={fieldClass}>
          <input
            type="url"
            placeholder="https://youtube.com/watch?v=…"
            value={form.youtube_url}
            onChange={setField('youtube_url')}
            className={inputClass}
          />
        </div>
      </div>

      <Switch
        checked={form.cancion_completa}
        onChange={(value) => setForm((prev) => ({ ...prev, cancion_completa: value }))}
        label="Canción completa"
      />

      {error && <p className="text-xs text-rose-400">{error}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-1 rounded-lg bg-amber-500 py-3 text-sm font-bold text-[#1c1206] transition-colors hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
      >
        {isSubmitting ? 'Subiendo…' : 'Subir solo'}
      </button>
    </form>
  );
}

function EditModal({ solo, onClose, onSaved, onToast }) {
  const [file, setFile] = useState(null);
  const [replacing, setReplacing] = useState(false);
  const [form, setForm] = useState({
    titulo: solo.titulo ?? '',
    artista: solo.artista ?? '',
    tonalidad: solo.tonalidad ?? '',
    nivel: solo.nivel ?? '',
    estilo: solo.estilo ?? '',
    descripcion: solo.descripcion ?? '',
    youtube_url: solo.youtube_url ?? '',
    cancion_completa: solo.cancion_completa ?? false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const setField = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    let storagePath = solo.storage_path;
    if (file) {
      const newPath = `${Date.now()}_${sanitizeFilename(file.name)}`;
      const { error: uploadError } = await supabase.storage.from(SOLOS_BUCKET).upload(newPath, file);
      if (uploadError) {
        setIsSubmitting(false);
        setError(uploadError.message);
        return;
      }
      await supabase.storage.from(SOLOS_BUCKET).remove([solo.storage_path]);
      storagePath = newPath;
    }

    const { error: updateError } = await supabase
      .from('solos')
      .update({
        storage_path: storagePath,
        titulo: form.titulo.trim(),
        artista: form.artista.trim() || null,
        tonalidad: form.tonalidad.trim() || null,
        nivel: form.nivel || null,
        estilo: form.estilo.trim() || null,
        descripcion: form.descripcion.trim() || null,
        youtube_url: form.youtube_url.trim() || null,
        cancion_completa: form.cancion_completa,
      })
      .eq('id', solo.id);

    setIsSubmitting(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }

    onToast(`"${form.titulo}" se actualizó correctamente.`);
    onSaved(solo.id);
    onClose();
  };

  const fieldClass =
    'flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#0b0f17] px-3.5 py-2.5 transition-colors focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-400/15';
  const inputClass = 'w-full border-none bg-transparent text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none';
  const labelClass = 'text-xs font-semibold tracking-wide text-slate-400';
  const currentFilename = solo.storage_path.replace(/^\d+_/, '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-[480px] flex-col gap-4 overflow-y-auto rounded-2xl border border-slate-800 bg-[#0d1220] p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-100">Editar solo</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-800"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Archivo .gp</label>
          {replacing ? (
            <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-[1.5px] border-dashed border-slate-700 p-4 text-center transition-colors hover:border-amber-400 hover:bg-amber-400/5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <path d="M17 8l-5-5-5 5" />
                <path d="M12 3v12" />
              </svg>
              <span className="text-[12.5px] font-semibold text-slate-300">
                {file ? file.name : 'Elegir nuevo archivo .gp'}
              </span>
              <input
                type="file"
                accept=".gp,.gp3,.gp4,.gp5,.gpx,.xml,.musicxml"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </label>
          ) : (
            <div className="flex items-center justify-between gap-2.5 rounded-lg border border-slate-800 bg-[#0b0f17] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                  <path d="M14 2v6h6" />
                </svg>
                <span className="truncate text-sm text-slate-300">{currentFilename}</span>
              </div>
              <button
                type="button"
                onClick={() => setReplacing(true)}
                className="shrink-0 rounded-md border border-slate-800 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-300 hover:bg-slate-800"
              >
                Reemplazar
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Título</label>
          <div className={fieldClass}>
            <input type="text" required value={form.titulo} onChange={setField('titulo')} className={inputClass} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Artista</label>
            <div className={fieldClass}>
              <input type="text" value={form.artista} onChange={setField('artista')} className={inputClass} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Tonalidad</label>
            <div className={fieldClass}>
              <input type="text" value={form.tonalidad} onChange={setField('tonalidad')} className={inputClass} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Nivel</label>
            <div className={fieldClass}>
              <select value={form.nivel} onChange={setField('nivel')} className={inputClass}>
                <option value="">Nivel…</option>
                {NIVELES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Estilo</label>
            <div className={fieldClass}>
              <input type="text" value={form.estilo} onChange={setField('estilo')} className={inputClass} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Descripción</label>
          <div className={fieldClass}>
            <textarea value={form.descripcion} onChange={setField('descripcion')} rows={2} className={`${inputClass} resize-none`} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Link de YouTube (opcional)</label>
          <div className={fieldClass}>
            <input type="url" value={form.youtube_url} onChange={setField('youtube_url')} className={inputClass} />
          </div>
        </div>

        <Switch
          checked={form.cancion_completa}
          onChange={(value) => setForm((prev) => ({ ...prev, cancion_completa: value }))}
          label="Canción completa"
        />

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="mt-1 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-800 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-[#1c1206] hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}

const ROW_COLORS = ['#f43f5e', '#10b981', '#f59e0b', '#6366f1', '#06b6d4'];

function SoloList({ solos, onDeleted, onEdit, onToast, highlightedId }) {
  const [confirmId, setConfirmId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (solo) => {
    setDeletingId(solo.id);
    await supabase.storage.from(SOLOS_BUCKET).remove([solo.storage_path]);
    await supabase.from('solos').delete().eq('id', solo.id);
    setDeletingId(null);
    setConfirmId(null);
    onToast(`"${solo.titulo}" se eliminó correctamente.`);
    onDeleted();
  };

  const openInPlayer = (solo) => {
    window.location.href = `/solo/${solo.id}`;
  };

  if (solos.length === 0) {
    return <p className="text-sm text-slate-500">Todavía no hay solos cargados.</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {solos.map((solo, i) => (
        <li
          key={solo.id}
          id={`solo-row-${solo.id}`}
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 transition-colors duration-700 hover:border-slate-700 ${
            highlightedId === solo.id
              ? 'border-amber-500/60 bg-amber-500/10'
              : 'border-slate-800 bg-[#0d1220]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style={{ background: ROW_COLORS[i % ROW_COLORS.length] }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="2">
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-100">{solo.titulo}</p>
              {solo.artista && <p className="text-xs text-slate-500">{solo.artista}</p>}
            </div>
          </div>

          {confirmId === solo.id ? (
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs text-slate-400">¿Borrar este solo?</span>
              <button
                type="button"
                onClick={() => handleDelete(solo)}
                disabled={deletingId === solo.id}
                className="rounded-md bg-rose-500 px-2.5 py-1.5 text-[11.5px] font-bold text-rose-50 hover:bg-rose-400 disabled:cursor-wait disabled:opacity-60"
              >
                {deletingId === solo.id ? 'Borrando…' : 'Sí, borrar'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmId(null)}
                className="rounded-md border border-slate-800 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-400 hover:bg-slate-800"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => openInPlayer(solo)}
                title="Abrir en el reproductor"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-800 text-slate-300 hover:bg-slate-800"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => onEdit(solo)}
                className="rounded-md border border-slate-800 px-3 py-1.5 text-[11.5px] font-semibold text-slate-300 hover:bg-slate-800"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => setConfirmId(solo.id)}
                className="rounded-md border border-rose-900/60 px-3 py-1.5 text-[11.5px] font-semibold text-rose-400 hover:bg-rose-950/40"
              >
                Borrar
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function AdminView() {
  const [session, setSession] = useState(undefined); // undefined = loading, null = no session
  const [solos, setSolos] = useState([]);
  const [editingSolo, setEditingSolo] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [highlightedId, setHighlightedId] = useState(null);

  const addToast = (message, type = 'success') => {
    setToasts((prev) => [...prev, { id: Date.now() + Math.random(), message, type }]);
  };
  const removeToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const loadSolos = (highlightId) => {
    supabase
      .from('solos')
      .select('*')
      .order('titulo', { ascending: true })
      .then(({ data }) => {
        setSolos(data ?? []);
        if (highlightId) setHighlightedId(highlightId);
      });
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user?.email === ADMIN_EMAIL) loadSolos();
  }, [session]);

  // Scrolls to and briefly highlights whichever solo was just added or
  // edited, so it's easy to spot in the list.
  useEffect(() => {
    if (!highlightedId) return undefined;
    document.getElementById(`solo-row-${highlightedId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const timer = setTimeout(() => setHighlightedId(null), 2500);
    return () => clearTimeout(timer);
  }, [highlightedId, solos]);

  // Lets a vault card's admin-only "Editar" button (?edit=<id>) jump
  // straight into editing that solo, without hunting for it in the list.
  useEffect(() => {
    if (session?.user?.email !== ADMIN_EMAIL || solos.length === 0) return;
    const editId = new URLSearchParams(window.location.search).get('edit');
    if (!editId) return;
    window.history.replaceState({}, '', '/admin');
    const entry = solos.find((s) => s.id === editId);
    if (entry) setEditingSolo(entry);
  }, [session, solos]);

  if (session === undefined) return null;
  if (!session) return <LoginForm />;
  if (session.user.email !== ADMIN_EMAIL) return <NotAdmin email={session.user.email} />;

  return (
    <div className="min-h-screen bg-[#0b0f17]">
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#0d1220] px-9 py-5">
        <div className="flex items-center gap-3">
          <LogoBadge size={34} iconSize={17} />
          <div>
            <h1 className="text-[15px] font-bold text-slate-100">Panel de administración</h1>
            <p className="text-xs text-slate-500">{session.user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <a
            href="/"
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            Bóveda de solos
          </a>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="M16 17l5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
            Cerrar sesión
          </button>
        </div>
      </div>

      <ToastContainer toasts={toasts} onExpire={removeToast} />

      <div className="mx-auto flex max-w-[760px] flex-col gap-7 p-6 sm:p-9">
        <UploadForm onUploaded={loadSolos} onToast={addToast} />

        <div className="flex flex-col gap-3">
          <h2 className="text-[15px] font-bold text-slate-100">Solos en la bóveda ({solos.length})</h2>
          <SoloList
            solos={solos}
            onDeleted={loadSolos}
            onEdit={setEditingSolo}
            onToast={addToast}
            highlightedId={highlightedId}
          />
        </div>
      </div>

      {editingSolo && (
        <EditModal solo={editingSolo} onClose={() => setEditingSolo(null)} onSaved={loadSolos} onToast={addToast} />
      )}
    </div>
  );
}
