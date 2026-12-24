// Extracts plain, serializable marker objects from alphaTab's live data model
// (Note instances) so React state never has to hold onto alphaTab internals.

export function noteToMarker(note) {
  return {
    id: note.id,
    string: note.string,
    fret: note.fret,
    realValue: note.realValue,
    hasBend: note.hasBend,
    hasSlide: note.slideInType !== 0 || note.slideOutType !== 0,
    hasHammer: note.isHammerPullOrigin || note.isHammerPullDestination,
  };
}

/** All stringed notes played within beat (ignores rests / pitched-only notes). */
export function markersFromBeat(beat) {
  if (!beat || !beat.notes) return [];
  return beat.notes.filter((n) => n.isStringed).map(noteToMarker);
}
