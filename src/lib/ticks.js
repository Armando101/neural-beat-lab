// Midi-tick helpers derived strictly from score.masterBars, as required by the
// alphaTab data model (MasterBar#start is already an absolute tick position,
// MasterBar#calculateDuration() gives the bar's length in ticks).

/**
 * Converts a 1-based [startBar, endBar] range into the {startTick, endTick}
 * shape expected by `api.playbackRange`. Bars are clamped to the song length.
 */
export function barRangeToTicks(score, startBar1, endBar1) {
  const masterBars = score.masterBars;
  const count = masterBars.length;
  const startBar = Math.max(1, Math.min(Math.round(startBar1), count));
  const endBar = Math.max(startBar, Math.min(Math.round(endBar1), count));

  const startMasterBar = masterBars[startBar - 1];
  const endMasterBar = masterBars[endBar - 1];

  return {
    startTick: startMasterBar.start,
    endTick: endMasterBar.start + endMasterBar.calculateDuration(),
    startBar,
    endBar,
  };
}

/** Finds the 1-based bar number that contains the given absolute midi tick. */
export function tickToBarNumber(score, tick) {
  const masterBars = score.masterBars;
  let barIndex = 0;
  for (let i = 0; i < masterBars.length; i++) {
    if (masterBars[i].start <= tick) {
      barIndex = i;
    } else {
      break;
    }
  }
  return barIndex + 1;
}

const TEMPO_AUTOMATION_TYPE = 0; // AutomationType.Tempo

/**
 * Real-world duration (in ms) of one bar, at the given masterBar's own tempo
 * and the current playback speed multiplier (0.5 = half speed = bar takes
 * twice as long). Independent of any note's own rhythmic value within the
 * bar - a bar is "numerator quarter notes at denominator value" worth of
 * time, which is exactly `(numerator * 4 / denominator)` quarter notes.
 *
 * Uses the bar's own tempo automation when the file declares one there,
 * otherwise falls back to the score's initial tempo (a later, unrelated
 * tempo change further back in the song without a local automation on this
 * bar won't be picked up - an acceptable simplification).
 */
export function barDurationMs(score, masterBar, playbackSpeed) {
  const tempoAutomation = masterBar.tempoAutomations.find((a) => a.type === TEMPO_AUTOMATION_TYPE);
  const bpm = tempoAutomation?.value ?? score.tempo;
  const quarterNotesInBar = (masterBar.timeSignatureNumerator * 4) / masterBar.timeSignatureDenominator;
  const effectiveBpm = bpm * playbackSpeed;
  return (quarterNotesInBar * 60000) / effectiveBpm;
}
