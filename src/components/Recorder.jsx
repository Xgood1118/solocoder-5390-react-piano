import React, { useState, useEffect, useRef, useCallback } from 'react'
import { audioEngine } from '../audio/AudioEngine.js'
import { downloadMidi, downloadJson } from '../utils/midiExport.js'

const THIRTY_MINUTES_MS = 30 * 60 * 1000

export default function Recorder({ currentTone, onToneChange, toneColor }) {
  const [isRecording, setIsRecording] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [events, setEvents] = useState([])
  const [recordingTime, setRecordingTime] = useState(0)
  const [showWarning, setShowWarning] = useState(false)

  const startTimeRef = useRef(0)
  const playStartTimeRef = useRef(0)
  const playbackIndexRef = useRef(0)
  const rafIdRef = useRef(null)
  const timerRef = useRef(null)
  const warningShownRef = useRef(false)

  const recordEvent = useCallback((type, midi) => {
    if (!isRecording) return
    const time = Date.now() - startTimeRef.current
    setEvents(prev => [...prev, { type, midi, time }])
  }, [isRecording])

  const recordToneChange = useCallback((toneName) => {
    if (!isRecording) return
    const time = Date.now() - startTimeRef.current
    setEvents(prev => [...prev, { type: 'toneChange', tone: toneName, time }])
  }, [isRecording])

  const handleToneChange = useCallback((toneName) => {
    recordToneChange(toneName)
    onToneChange(toneName)
  }, [recordToneChange, onToneChange])

  useEffect(() => {
    const handleNoteOn = (e) => {
      if (e.detail?.midi !== undefined) {
        recordEvent('noteOn', e.detail.midi)
      }
    }
    const handleNoteOff = (e) => {
      if (e.detail?.midi !== undefined) {
        recordEvent('noteOff', e.detail.midi)
      }
    }

    window.addEventListener('piano:noteOn', handleNoteOn)
    window.addEventListener('piano:noteOff', handleNoteOff)

    return () => {
      window.removeEventListener('piano:noteOn', handleNoteOn)
      window.removeEventListener('piano:noteOff', handleNoteOff)
    }
  }, [recordEvent])

  const startRecording = () => {
    setEvents([])
    setIsRecording(true)
    setIsPlaying(false)
    setShowWarning(false)
    warningShownRef.current = false
    startTimeRef.current = Date.now()
    setRecordingTime(0)

    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current
      setRecordingTime(elapsed)
      if (elapsed > THIRTY_MINUTES_MS && !warningShownRef.current) {
        warningShownRef.current = true
        setShowWarning(true)
      }
    }, 1000)
  }

  const stopRecording = () => {
    setIsRecording(false)
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  const stopPlayback = useCallback(() => {
    setIsPlaying(false)
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }
    audioEngine.allNotesOff()
  }, [])

  const playRecording = useCallback(() => {
    if (events.length === 0 || !audioEngine.audioContext) return

    setIsPlaying(true)
    playbackIndexRef.current = 0
    playStartTimeRef.current = audioEngine.audioContext.currentTime

    const originalTone = currentTone

    const playLoop = () => {
      const now = audioEngine.audioContext.currentTime - playStartTimeRef.current
      const nowMs = now * 1000

      while (playbackIndexRef.current < events.length) {
        const event = events[playbackIndexRef.current]
        if (event.time <= nowMs) {
          if (event.type === 'noteOn') {
            audioEngine.noteOn(event.midi)
          } else if (event.type === 'noteOff') {
            audioEngine.noteOff(event.midi)
          } else if (event.type === 'toneChange') {
            audioEngine.setTone(event.tone)
            onToneChange(event.tone)
          }
          playbackIndexRef.current++
        } else {
          break
        }
      }

      if (playbackIndexRef.current >= events.length) {
        audioEngine.setTone(originalTone)
        onToneChange(originalTone)
        setIsPlaying(false)
        return
      }

      rafIdRef.current = requestAnimationFrame(playLoop)
    }

    rafIdRef.current = requestAnimationFrame(playLoop)
  }, [events, currentTone, onToneChange])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current)
    }
  }, [])

  const formatTime = (ms) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleExportMidi = () => {
    const noteEvents = events.filter(e => e.type === 'noteOn' || e.type === 'noteOff')
    downloadMidi(noteEvents, `piano-recording-${Date.now()}.mid`)
  }

  const handleExportJson = () => {
    downloadJson(events, `piano-recording-${Date.now()}.json`)
  }

  const hasEvents = events.length > 0

  return (
    <div className="control-group">
      <label className="control-label">录制回放</label>
      <div className="recorder-controls">
        <button
          className={`record-btn ${isRecording ? 'active' : ''}`}
          onClick={isRecording ? stopRecording : startRecording}
          style={{ borderColor: isRecording ? '#ef4444' : toneColor }}
        >
          {isRecording ? '⏹ 停止' : '● 录制'}
        </button>

        <button
          className="play-btn"
          onClick={isPlaying ? stopPlayback : playRecording}
          disabled={!hasEvents || isRecording}
          style={{ borderColor: toneColor }}
        >
          {isPlaying ? '⏹ 停止' : '▶ 播放'}
        </button>

        <button
          className="export-btn"
          onClick={handleExportMidi}
          disabled={!hasEvents || isRecording || isPlaying}
        >
          导出 MIDI
        </button>

        <button
          className="export-btn"
          onClick={handleExportJson}
          disabled={!hasEvents || isRecording || isPlaying}
        >
          导出 JSON
        </button>

        <span className="recording-time">
          {formatTime(recordingTime)}
        </span>
      </div>

      {showWarning && (
        <div className="warning-banner">
          ⚠️ 录音已超过 30 分钟，性能可能会下降
        </div>
      )}
    </div>
  )
}
