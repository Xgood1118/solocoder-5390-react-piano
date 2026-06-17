import React, { useState, useEffect, useCallback, useReducer, useRef } from 'react'
import { audioEngine } from './audio/AudioEngine.js'
import { TONES } from './audio/tones.js'
import { getOctaveRange, KEYBOARD_MAP } from './utils/midi.js'
import { detectChord } from './utils/chordDetector.js'
import Keyboard from './components/Keyboard.jsx'
import ToneSelector from './components/ToneSelector.jsx'
import Metronome from './components/Metronome.jsx'
import Recorder from './components/Recorder.jsx'
import Controls from './components/Controls.jsx'
import Spectrum from './components/Spectrum.jsx'

const initialState = {
  numOctaves: 3,
  startOctave: 3,
  currentTone: 'piano',
  activeNotes: [],
  sustainActive: false,
  metronomeRunning: false,
  metronomeBpm: 120,
  metronomeTimeSig: '4/4',
  detectedChord: null
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_NUM_OCTAVES':
      return { ...state, numOctaves: action.payload }
    case 'SET_TONE':
      return { ...state, currentTone: action.payload }
    case 'SET_ACTIVE_NOTES':
      return { ...state, activeNotes: action.payload }
    case 'SET_SUSTAIN':
      return { ...state, sustainActive: action.payload }
    case 'TOGGLE_METRONOME':
      return { ...state, metronomeRunning: !state.metronomeRunning }
    case 'SET_BPM':
      return { ...state, metronomeBpm: action.payload }
    case 'SET_TIME_SIG':
      return { ...state, metronomeTimeSig: action.payload }
    case 'SET_CHORD':
      return { ...state, detectedChord: action.payload }
    default:
      return state
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [isAudioReady, setIsAudioReady] = useState(false)
  const [showMobileHint, setShowMobileHint] = useState(false)
  const audioInitializedRef = useRef(false)

  const notes = getOctaveRange(state.numOctaves, state.startOctave)
  const toneColor = TONES[state.currentTone].color

  const initAudio = useCallback(async () => {
    if (audioInitializedRef.current) return
    audioInitializedRef.current = true

    audioEngine.init()
    await audioEngine.resume()
    setIsAudioReady(true)
    setShowMobileHint(false)
  }, [])

  useEffect(() => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    if (isMobile) {
      setShowMobileHint(true)
    } else {
      const handleFirstInteraction = () => {
        initAudio()
        window.removeEventListener('click', handleFirstInteraction)
        window.removeEventListener('keydown', handleFirstInteraction)
      }
      window.addEventListener('click', handleFirstInteraction, { once: true })
      window.addEventListener('keydown', handleFirstInteraction, { once: true })
    }

    return () => {
      audioEngine.allNotesOff()
    }
  }, [initAudio])

  useEffect(() => {
    audioEngine.onNoteChange = (activeMidis) => {
      dispatch({ type: 'SET_ACTIVE_NOTES', payload: activeMidis })
      const chord = detectChord(activeMidis)
      dispatch({ type: 'SET_CHORD', payload: chord })
    }

    return () => {
      audioEngine.onNoteChange = null
    }
  }, [])

  const handleNoteOn = useCallback((midi) => {
    if (!isAudioReady) return
    audioEngine.noteOn(midi)
    window.dispatchEvent(new CustomEvent('piano:noteOn', { detail: { midi } }))
  }, [isAudioReady])

  const handleNoteOff = useCallback((midi) => {
    if (!isAudioReady) return
    audioEngine.noteOff(midi)
    window.dispatchEvent(new CustomEvent('piano:noteOff', { detail: { midi } }))
  }, [isAudioReady])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.repeat) return

      if (e.code === 'Space') {
        e.preventDefault()
        if (!isAudioReady) {
          initAudio()
          return
        }
        dispatch({ type: 'SET_SUSTAIN', payload: true })
        audioEngine.setSustainPedal(true)
        return
      }

      const key = e.key.toLowerCase()
      const midi = KEYBOARD_MAP[key]
      if (midi !== undefined) {
        e.preventDefault()
        if (!isAudioReady) {
          initAudio().then(() => handleNoteOn(midi))
        } else {
          handleNoteOn(midi)
        }
      }
    }

    const handleKeyUp = (e) => {
      if (e.code === 'Space') {
        e.preventDefault()
        dispatch({ type: 'SET_SUSTAIN', payload: false })
        audioEngine.setSustainPedal(false)
        return
      }

      const key = e.key.toLowerCase()
      const midi = KEYBOARD_MAP[key]
      if (midi !== undefined) {
        e.preventDefault()
        handleNoteOff(midi)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [isAudioReady, handleNoteOn, handleNoteOff, initAudio])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        audioEngine.allNotesOff()
      } else if (audioEngine.audioContext) {
        audioEngine.resume()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  const handleOctavesChange = useCallback((num) => {
    audioEngine.allNotesOff()
    dispatch({ type: 'SET_NUM_OCTAVES', payload: num })
  }, [])

  const handleToneChange = useCallback((toneName) => {
    audioEngine.setTone(toneName)
    dispatch({ type: 'SET_TONE', payload: toneName })
  }, [])

  const handleSustainToggle = useCallback(() => {
    const newValue = !state.sustainActive
    dispatch({ type: 'SET_SUSTAIN', payload: newValue })
    audioEngine.setSustainPedal(newValue)
  }, [state.sustainActive])

  return (
    <div className="app-container">
      {showMobileHint && (
        <div className="mobile-hint-overlay" onClick={initAudio}>
          <div className="mobile-hint-content">
            <h2>🎹 React Piano</h2>
            <p>点击屏幕开始演奏</p>
            <p className="hint-sub">建议横屏使用以获得最佳体验</p>
            <button className="start-btn" onClick={(e) => { e.stopPropagation(); initAudio() }}>
              开始演奏
            </button>
          </div>
        </div>
      )}

      <header className="app-header">
        <div className="header-left">
          <h1 className="app-title">🎹 React Piano</h1>
          {state.detectedChord && (
            <div className="chord-display" style={{ borderColor: toneColor }}>
              <span className="chord-symbol" style={{ color: toneColor }}>
                {state.detectedChord.symbol}
              </span>
              <span className="chord-name">{state.detectedChord.name}</span>
            </div>
          )}
        </div>
        {!isAudioReady && !showMobileHint && (
          <button className="audio-init-btn" onClick={initAudio}>
            点击启用音频
          </button>
        )}
      </header>

      <div className="spectrum-container">
        <Spectrum toneColor={toneColor} />
      </div>

      <div className="controls-panel">
        <ToneSelector
          currentTone={state.currentTone}
          onToneChange={handleToneChange}
        />

        <Recorder
          currentTone={state.currentTone}
          onToneChange={handleToneChange}
          toneColor={toneColor}
        />

        <Metronome
          isRunning={state.metronomeRunning}
          onToggle={() => dispatch({ type: 'TOGGLE_METRONOME' })}
          bpm={state.metronomeBpm}
          onBpmChange={(bpm) => dispatch({ type: 'SET_BPM', payload: bpm })}
          timeSig={state.metronomeTimeSig}
          onTimeSigChange={(sig) => dispatch({ type: 'SET_TIME_SIG', payload: sig })}
        />

        <Controls
          numOctaves={state.numOctaves}
          onOctavesChange={handleOctavesChange}
          sustainActive={state.sustainActive}
          onSustainToggle={handleSustainToggle}
        />
      </div>

      <div className="keyboard-wrapper">
        <Keyboard
          notes={notes}
          activeNotes={state.activeNotes}
          onNoteOn={handleNoteOn}
          onNoteOff={handleNoteOff}
          toneColor={toneColor}
          startOctave={state.startOctave}
        />
      </div>

      <footer className="app-footer">
        <div className="keyboard-hint">
          <span>键盘映射: </span>
          <kbd>A</kbd><kbd>W</kbd><kbd>S</kbd><kbd>E</kbd><kbd>D</kbd><kbd>F</kbd>
          <kbd>T</kbd><kbd>G</kbd><kbd>Y</kbd><kbd>H</kbd><kbd>U</kbd><kbd>J</kbd>
          <span className="hint-sep">|</span>
          <kbd>空格</kbd><span>延音</span>
        </div>
      </footer>
    </div>
  )
}
