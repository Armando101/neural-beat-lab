// Music theory helpers shared by the fretboard and analysis panel.
// All pitch math works on MIDI note numbers (alphaTab's Note#realValue).

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function pitchClass(realValue) {
  return ((realValue % 12) + 12) % 12;
}

export function noteName(realValue) {
  return NOTE_NAMES[pitchClass(realValue)];
}
