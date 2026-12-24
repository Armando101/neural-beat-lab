import { useEffect, useState } from 'react';
import { supabase, SOLOS_BUCKET } from '../lib/supabaseClient';

// When two rows share the same titulo+artista (e.g. two tab versions of the
// same song), their titles collide in the vault. Disambiguate with
// "(Solo N)", numbered by upload order, so both show up clearly instead of
// looking like duplicates.
function withSoloNumbers(rows) {
  const counts = new Map();
  for (const row of rows) {
    const key = `${row.titulo}|${row.artista}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const seen = new Map();
  return rows.map((row) => {
    const key = `${row.titulo}|${row.artista}`;
    if (counts.get(key) <= 1) return row;
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return { ...row, titulo: `${row.titulo} (Solo ${n})` };
  });
}

export function useSoloVault() {
  const [solos, setSolos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    supabase
      .from('solos')
      .select('*')
      .order('created_at', { ascending: true })
      .then(({ data, error: queryError }) => {
        if (cancelled) return;
        if (queryError) {
          setError(queryError.message);
          setLoading(false);
          return;
        }

        const withUrls = data.map((row) => ({
          id: row.id,
          titulo: row.titulo,
          artista: row.artista,
          nivel: row.nivel,
          tonalidad: row.tonalidad,
          estilo: row.estilo,
          descripcion: row.descripcion,
          youtubeUrl: row.youtube_url,
          cancionCompleta: row.cancion_completa,
          archivo: supabase.storage.from(SOLOS_BUCKET).getPublicUrl(row.storage_path).data.publicUrl,
        }));

        setSolos(withSoloNumbers(withUrls).sort((a, b) => a.titulo.localeCompare(b.titulo, 'es')));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { solos, loading, error };
}
