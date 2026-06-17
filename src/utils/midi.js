const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export function midiToNoteName(midi) {
  const octave = Math.floor(midi / 12) - 1
  const note = NOTE_NAMES[midi % 12]
  return `${note}${octave}`
}

export function noteNameToMidi(noteName) {
  const match = noteName.match(/^([A-G]#?)(-?\d+)$/)
  if (!match) return null
  const [, note, octaveStr] = match
  const octave = parseInt(octaveStr, 10)
  const noteIndex = NOTE_NAMES.indexOf(note)
  if (noteIndex === -1) return null
  return (octave + 1) * 12 + noteIndex
}

export function isBlackKey(midi) {
  const note = midi % 12
  return [1, 3, 6, 8, 10].includes(note)
}

export function getOctaveRange(numOctaves, startOctave = 3) {
  const startMidi = (startOctave + 1) * 12
  const endMidi = startMidi + numOctaves * 12
  const notes = []
  for (let midi = startMidi; midi <= endMidi; midi++) {
    notes.push(midi)
  }
  return notes
}

export function getWhiteKeys(notes) {
  return notes.filter(midi => !isBlackKey(midi))
}

export function getBlackKeys(notes) {
  return notes.filter(midi => isBlackKey(midi))
}

export const KEYBOARD_MAP = {
  'a': 60, 'w': 61, 's': 62, 'e': 63, 'd': 64,
  'f': 65, 't': 66, 'g': 67, 'y': 68, 'h': 69,
  'u': 70, 'j': 71, 'k': 72, 'o': 73, 'l': 74,
  'p': 75, ';': 76, "'": 77
}

export function getKeyboardKeyForMidi(midi) {
  for (const [key, m] of Object.entries(KEYBOARD_MAP)) {
    if (m === midi) return key.toUpperCase()
  }
  return null
}
