export const TONES = {
  piano: {
    name: '钢琴',
    waveform: 'triangle',
    adsr: {
      attack: 0.005,
      decay: 0.3,
      sustain: 0.1,
      release: 0.8
    },
    color: '#4ecdc4',
    detune: 0
  },
  electricPiano: {
    name: '电钢琴',
    waveform: 'sawtooth',
    adsr: {
      attack: 0.002,
      decay: 0.15,
      sustain: 0.2,
      release: 0.5
    },
    color: '#a855f7',
    detune: 5
  },
  organ: {
    name: '风琴',
    waveform: 'square',
    adsr: {
      attack: 0.01,
      decay: 0.1,
      sustain: 0.6,
      release: 0.3
    },
    color: '#f59e0b',
    detune: -3
  },
  pad: {
    name: '合成器 Pad',
    waveform: 'sine',
    adsr: {
      attack: 0.5,
      decay: 0.8,
      sustain: 0.4,
      release: 2.5
    },
    color: '#ec4899',
    detune: 7
  }
}

export const TONE_ORDER = ['piano', 'electricPiano', 'organ', 'pad']
