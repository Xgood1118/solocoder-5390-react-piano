import { midiToFreq } from '../utils/midi.js'
import { TONES } from './tones.js'

class AudioEngine {
  constructor() {
    this.audioContext = null
    this.analyser = null
    this.masterGain = null
    this.activeNotes = new Map()
    this.currentTone = 'piano'
    this.sustainPedal = false
    this.sustainedNotes = new Set()
    this.onNoteChange = null
  }

  init() {
    if (this.audioContext) return this.audioContext

    this.audioContext = new (window.AudioContext || window.webkitAudioContext)()

    this.masterGain = this.audioContext.createGain()
    this.masterGain.gain.value = 0.3

    this.analyser = this.audioContext.createAnalyser()
    this.analyser.fftSize = 2048

    this.masterGain.connect(this.analyser)
    this.analyser.connect(this.audioContext.destination)

    return this.audioContext
  }

  async resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume()
    }
  }

  setTone(toneName) {
    this.currentTone = toneName
  }

  getTone() {
    return TONES[this.currentTone]
  }

  setSustainPedal(active) {
    this.sustainPedal = active
    if (!active) {
      this.sustainedNotes.forEach(midi => {
        if (!this.activeNotes.has(midi) || !this.activeNotes.get(midi).held) {
          this._releaseNote(midi)
        }
      })
      this.sustainedNotes.clear()
    }
  }

  noteOn(midi, velocity = 0.8) {
    if (!this.audioContext) return

    const existingNote = this.activeNotes.get(midi)
    if (existingNote && existingNote.held) return

    if (existingNote) {
      this._cleanupNote(midi)
    }

    const tone = this.getTone()
    const freq = midiToFreq(midi)
    const now = this.audioContext.currentTime

    const osc1 = this.audioContext.createOscillator()
    const osc2 = this.audioContext.createOscillator()
    const gainNode = this.audioContext.createGain()

    osc1.type = tone.waveform
    osc1.frequency.value = freq
    osc1.detune.value = tone.detune

    osc2.type = tone.waveform
    osc2.frequency.value = freq * 2
    osc2.detune.value = tone.detune
    const osc2Gain = this.audioContext.createGain()
    osc2Gain.gain.value = 0.3

    gainNode.gain.setValueAtTime(0, now)
    gainNode.gain.linearRampToValueAtTime(velocity, now + tone.adsr.attack)
    gainNode.gain.linearRampToValueAtTime(velocity * tone.adsr.sustain, now + tone.adsr.attack + tone.adsr.decay)

    osc1.connect(gainNode)
    osc2.connect(osc2Gain)
    osc2Gain.connect(gainNode)
    gainNode.connect(this.masterGain)

    osc1.start(now)
    osc2.start(now)

    this.activeNotes.set(midi, {
      osc1,
      osc2,
      osc2Gain,
      gainNode,
      held: true,
      velocity
    })

    if (this.onNoteChange) {
      this.onNoteChange(this.getActiveMidis())
    }
  }

  noteOff(midi) {
    if (!this.audioContext) return

    const note = this.activeNotes.get(midi)
    if (!note) return

    note.held = false

    if (this.sustainPedal) {
      this.sustainedNotes.add(midi)
      return
    }

    this._releaseNote(midi)
  }

  _releaseNote(midi) {
    const note = this.activeNotes.get(midi)
    if (!note) return

    const tone = this.getTone()
    const now = this.audioContext.currentTime

    try {
      note.gainNode.gain.cancelScheduledValues(now)
      note.gainNode.gain.setValueAtTime(note.gainNode.gain.value, now)
      note.gainNode.gain.linearRampToValueAtTime(0, now + tone.adsr.release)
    } catch (e) {
      console.warn('Gain node error:', e)
    }

    const releaseTime = tone.adsr.release * 1000 + 50
    setTimeout(() => this._cleanupNote(midi), releaseTime)
  }

  _cleanupNote(midi) {
    const note = this.activeNotes.get(midi)
    if (!note) return

    try {
      note.osc1.stop()
      note.osc2.stop()
      note.osc1.disconnect()
      note.osc2.disconnect()
      note.osc2Gain.disconnect()
      note.gainNode.disconnect()
    } catch (e) {
      console.warn('Cleanup error:', e)
    }

    this.activeNotes.delete(midi)

    if (this.onNoteChange) {
      this.onNoteChange(this.getActiveMidis())
    }
  }

  allNotesOff() {
    this.sustainedNotes.clear()
    const activeMidis = Array.from(this.activeNotes.keys())
    activeMidis.forEach(midi => this._releaseNote(midi))
  }

  getActiveMidis() {
    return Array.from(this.activeNotes.keys()).filter(midi => this.activeNotes.get(midi).held)
  }

  playClick(isStrong = false) {
    if (!this.audioContext) return

    const osc = this.audioContext.createOscillator()
    const gain = this.audioContext.createGain()
    const now = this.audioContext.currentTime

    osc.type = 'sine'
    osc.frequency.value = isStrong ? 1000 : 800

    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(isStrong ? 0.5 : 0.3, now + 0.001)
    gain.gain.linearRampToValueAtTime(0, now + 0.05)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start(now)
    osc.stop(now + 0.1)

    setTimeout(() => {
      try {
        osc.disconnect()
        gain.disconnect()
      } catch (e) {}
    }, 150)
  }

  getFrequencyData() {
    if (!this.analyser) return new Uint8Array(0)
    const bufferLength = this.analyser.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)
    this.analyser.getByteFrequencyData(dataArray)
    return dataArray
  }

  getTimeDomainData() {
    if (!this.analyser) return new Uint8Array(0)
    const bufferLength = this.analyser.fftSize
    const dataArray = new Uint8Array(bufferLength)
    this.analyser.getByteTimeDomainData(dataArray)
    return dataArray
  }
}

export const audioEngine = new AudioEngine()
