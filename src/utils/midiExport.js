export function eventsToMidi(events, ticksPerBeat = 480) {
  const buffer = []

  function writeInt16(value) {
    buffer.push((value >> 8) & 0xff, value & 0xff)
  }

  function writeInt32(value) {
    buffer.push(
      (value >> 24) & 0xff,
      (value >> 16) & 0xff,
      (value >> 8) & 0xff,
      value & 0xff
    )
  }

  function writeVarInt(value) {
    if (value < 0x80) {
      buffer.push(value)
    } else if (value < 0x4000) {
      buffer.push(0x80 | (value >> 7), value & 0x7f)
    } else if (value < 0x200000) {
      buffer.push(0x80 | (value >> 14), 0x80 | ((value >> 7) & 0x7f), value & 0x7f)
    } else {
      buffer.push(
        0x80 | (value >> 21),
        0x80 | ((value >> 14) & 0x7f),
        0x80 | ((value >> 7) & 0x7f),
        value & 0x7f
      )
    }
  }

  const noteOnEvents = events.filter(e => e.type === 'noteOn')
  const noteOffEvents = events.filter(e => e.type === 'noteOff')
  const toneEvents = events.filter(e => e.type === 'toneChange')

  const allMidiEvents = [...events]
    .filter(e => e.type !== 'toneChange')
    .sort((a, b) => a.time - b.time)

  if (allMidiEvents.length === 0) return null

  const durationMs = allMidiEvents[allMidiEvents.length - 1].time
  const bpm = 120
  const msPerBeat = 60000 / bpm
  const msPerTick = msPerBeat / ticksPerBeat

  buffer.push(0x4d, 0x54, 0x68, 0x64)
  writeInt32(6)
  writeInt16(0)
  writeInt16(2)
  writeInt16(ticksPerBeat)

  const trackBuffer = []
  let lastTime = 0

  trackBuffer.push(0)
  trackBuffer.push(0xff, 0x51, 0x03)
  const microsecondsPerBeat = Math.round(60000000 / bpm)
  trackBuffer.push(
    (microsecondsPerBeat >> 16) & 0xff,
    (microsecondsPerBeat >> 8) & 0xff,
    microsecondsPerBeat & 0xff
  )

  const trackEvents = [...events].sort((a, b) => a.time - b.time)

  for (const event of trackEvents) {
    const eventTick = Math.round(event.time / msPerTick)
    const delta = eventTick - lastTime
    lastTime = eventTick

    if (event.type === 'noteOn') {
      writeVarInt(delta)
      trackBuffer.push(0x90, event.midi, 0x64)
    } else if (event.type === 'noteOff') {
      writeVarInt(delta)
      trackBuffer.push(0x80, event.midi, 0x00)
    }
  }

  writeVarInt(0)
  trackBuffer.push(0xff, 0x2f, 0x00)

  const trackLength = trackBuffer.length

  buffer.push(0x4d, 0x54, 0x72, 0x6b)
  writeInt32(trackLength)
  buffer.push(...trackBuffer)

  return new Uint8Array(buffer)
}

export function downloadMidi(events, filename = 'recording.mid') {
  const midiData = eventsToMidi(events)
  if (!midiData) return

  const blob = new Blob([midiData], { type: 'audio/midi' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function downloadJson(events, filename = 'recording.json') {
  const data = JSON.stringify({
    version: 1,
    createdAt: new Date().toISOString(),
    events
  }, null, 2)

  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
