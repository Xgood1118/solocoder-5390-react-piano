const CHORD_TYPES = [
  { name: '大三和弦', intervals: [0, 4, 7], symbol: '' },
  { name: '小三和弦', intervals: [0, 3, 7], symbol: 'm' },
  { name: '增三和弦', intervals: [0, 4, 8], symbol: 'aug' },
  { name: '减三和弦', intervals: [0, 3, 6], symbol: 'dim' },
  { name: '大七和弦', intervals: [0, 4, 7, 11], symbol: 'maj7' },
  { name: '小七和弦', intervals: [0, 3, 7, 10], symbol: 'm7' },
  { name: '属七和弦', intervals: [0, 4, 7, 10], symbol: '7' },
  { name: '减七和弦', intervals: [0, 3, 6, 9], symbol: 'dim7' },
  { name: '半减七和弦', intervals: [0, 3, 6, 10], symbol: 'm7b5' },
  { name: '小大七和弦', intervals: [0, 3, 7, 11], symbol: 'mMaj7' },
  { name: '六和弦', intervals: [0, 4, 7, 9], symbol: '6' },
  { name: '小六和弦', intervals: [0, 3, 7, 9], symbol: 'm6' },
  { name: '挂四和弦', intervals: [0, 5, 7], symbol: 'sus4' },
  { name: '挂二和弦', intervals: [0, 2, 7], symbol: 'sus2' }
]

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

function getIntervals(midis) {
  if (midis.length < 3) return []

  const sorted = [...midis].sort((a, b) => a - b)
  const base = sorted[0]
  return sorted.map(m => (m - base) % 12).sort((a, b) => a - b)
}

function matchChord(intervals) {
  for (const chord of CHORD_TYPES) {
    if (intervals.length !== chord.intervals.length) continue

    const matches = chord.intervals.every((interval, i) => intervals[i] === interval)
    if (matches) return chord
  }
  return null
}

export function detectChord(activeMidis) {
  if (!activeMidis || activeMidis.length < 3) return null

  const uniquePitches = [...new Set(activeMidis.map(m => m % 12))].sort((a, b) => a - b)

  if (uniquePitches.length < 3) return null

  for (let i = 0; i < uniquePitches.length; i++) {
    const root = uniquePitches[i]
    const rotated = uniquePitches
      .map(p => (p - root + 12) % 12)
      .sort((a, b) => a - b)

    const chord = matchChord(rotated)
    if (chord) {
      return {
        root: NOTE_NAMES[root],
        name: chord.name,
        symbol: `${NOTE_NAMES[root]}${chord.symbol}`,
        intervals: chord.intervals
      }
    }
  }

  const bassMidi = Math.min(...activeMidis)
  const bassNote = NOTE_NAMES[bassMidi % 12]
  return {
    root: bassNote,
    name: '未知和弦',
    symbol: bassNote,
    intervals: getIntervals(activeMidis)
  }
}
