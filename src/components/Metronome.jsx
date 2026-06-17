import React, { useState, useEffect, useRef, useCallback } from 'react'
import { audioEngine } from '../audio/AudioEngine.js'

const TIME_SIGNATURES = [
  { value: '4/4', beats: 4, noteValue: 4 },
  { value: '3/4', beats: 3, noteValue: 4 },
  { value: '6/8', beats: 6, noteValue: 8 }
]

export default function Metronome({ isRunning, onToggle, bpm, onBpmChange, timeSig, onTimeSigChange }) {
  const [currentBeat, setCurrentBeat] = useState(0)
  const intervalRef = useRef(null)
  const nextNoteTimeRef = useRef(0)
  const beatIndexRef = useRef(0)
  const lookahead = 25
  const scheduleAheadTime = 0.1

  const scheduleClick = useCallback((time, beatNumber) => {
    const isStrong = beatNumber === 0
    audioEngine.playClick(isStrong)
    setCurrentBeat(beatNumber)
  }, [])

  const scheduler = useCallback(() => {
    const sig = TIME_SIGNATURES.find(s => s.value === timeSig) || TIME_SIGNATURES[0]
    const secondsPerBeat = 60.0 / bpm * (4 / sig.noteValue)

    while (nextNoteTimeRef.current < audioEngine.audioContext.currentTime + scheduleAheadTime) {
      scheduleClick(nextNoteTimeRef.current, beatIndexRef.current)
      nextNoteTimeRef.current += secondsPerBeat
      beatIndexRef.current = (beatIndexRef.current + 1) % sig.beats
    }
  }, [bpm, timeSig, scheduleClick])

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      setCurrentBeat(0)
      beatIndexRef.current = 0
      return
    }

    if (!audioEngine.audioContext) return

    nextNoteTimeRef.current = audioEngine.audioContext.currentTime + 0.1
    intervalRef.current = setInterval(scheduler, lookahead)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isRunning, scheduler])

  const sig = TIME_SIGNATURES.find(s => s.value === timeSig) || TIME_SIGNATURES[0]

  return (
    <div className="control-group">
      <label className="control-label">节拍器</label>
      <div className="metronome-controls">
        <button
          className={`metronome-toggle ${isRunning ? 'active' : ''}`}
          onClick={onToggle}
        >
          {isRunning ? '⏸ 暂停' : '▶ 开始'}
        </button>

        <div className="metronome-beats">
          {Array.from({ length: sig.beats }).map((_, i) => (
            <div
              key={i}
              className={`beat-indicator ${currentBeat === i && isRunning ? 'active' : ''} ${i === 0 ? 'strong' : ''}`}
            />
          ))}
        </div>

        <div className="bpm-control">
          <span className="control-value">{bpm} BPM</span>
          <input
            type="range"
            min="40"
            max="240"
            value={bpm}
            onChange={(e) => onBpmChange(parseInt(e.target.value, 10))}
            className="slider"
          />
        </div>

        <div className="timesig-control">
          {TIME_SIGNATURES.map(sig => (
            <button
              key={sig.value}
              className={`timesig-btn ${timeSig === sig.value ? 'active' : ''}`}
              onClick={() => onTimeSigChange(sig.value)}
            >
              {sig.value}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
