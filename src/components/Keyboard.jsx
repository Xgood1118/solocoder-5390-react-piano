import React, { useMemo, useRef, useState, useLayoutEffect, useEffect, useCallback } from 'react'
import { getWhiteKeys, getBlackKeys, isBlackKey, midiToNoteName, getKeyboardKeyForMidi } from '../utils/midi.js'

const WHITE_KEY_RATIO = 0.6
const BLACK_KEY_WIDTH_RATIO = 0.6
const BLACK_KEY_HEIGHT_RATIO = 0.62

export default function Keyboard({
  notes,
  activeNotes,
  onNoteOn,
  onNoteOff,
  toneColor,
  startOctave = 3
}) {
  const containerRef = useRef(null)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const touchMapRef = useRef(new Map())

  const whiteKeys = useMemo(() => getWhiteKeys(notes), [notes])
  const blackKeys = useMemo(() => getBlackKeys(notes), [notes])

  useLayoutEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        setDimensions({ width: rect.width, height: rect.height })
      }
    }

    updateDimensions()
    window.addEventListener('resize', updateDimensions)
    window.addEventListener('orientationchange', updateDimensions)
    return () => {
      window.removeEventListener('resize', updateDimensions)
      window.removeEventListener('orientationchange', updateDimensions)
    }
  }, [])

  const whiteKeyWidth = Math.max(1, dimensions.width / whiteKeys.length)

  const getKeyPositions = useCallback(() => {
    const positions = new Map()
    let whiteIndex = 0

    for (let i = 0; i < notes.length; i++) {
      const midi = notes[i]
      if (!isBlackKey(midi)) {
        positions.set(midi, {
          x: whiteIndex * whiteKeyWidth,
          isBlack: false
        })
        whiteIndex++
      } else {
        const prevWhiteIndex = whiteIndex - 1
        positions.set(midi, {
          x: prevWhiteIndex * whiteKeyWidth + whiteKeyWidth * (1 - BLACK_KEY_WIDTH_RATIO / 2),
          isBlack: true
        })
      }
    }
    return positions
  }, [notes, whiteKeyWidth])

  const keyPositions = useMemo(() => getKeyPositions(), [getKeyPositions])

  const findKeyAtPosition = useCallback((clientX, clientY) => {
    if (!containerRef.current) return null
    const rect = containerRef.current.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top

    for (const midi of blackKeys) {
      const pos = keyPositions.get(midi)
      if (!pos) continue
      const bw = whiteKeyWidth * BLACK_KEY_WIDTH_RATIO
      const bh = dimensions.height * BLACK_KEY_HEIGHT_RATIO
      if (x >= pos.x && x < pos.x + bw && y < bh) {
        return midi
      }
    }

    for (const midi of whiteKeys) {
      const pos = keyPositions.get(midi)
      if (!pos) continue
      if (x >= pos.x && x < pos.x + whiteKeyWidth) {
        return midi
      }
    }
    return null
  }, [keyPositions, whiteKeyWidth, blackKeys, whiteKeys, dimensions.height])

  const handleTouchStart = (e) => {
    e.preventDefault()
    const touches = e.changedTouches
    for (let i = 0; i < touches.length; i++) {
      const touch = touches[i]
      const midi = findKeyAtPosition(touch.clientX, touch.clientY)
      if (midi !== null) {
        touchMapRef.current.set(touch.identifier, midi)
        onNoteOn(midi)
      }
    }
  }

  const handleTouchMove = (e) => {
    e.preventDefault()
    const touches = e.changedTouches
    for (let i = 0; i < touches.length; i++) {
      const touch = touches[i]
      const oldMidi = touchMapRef.current.get(touch.identifier)
      const newMidi = findKeyAtPosition(touch.clientX, touch.clientY)
      if (oldMidi !== newMidi) {
        if (oldMidi !== null && oldMidi !== undefined) {
          onNoteOff(oldMidi)
        }
        if (newMidi !== null) {
          touchMapRef.current.set(touch.identifier, newMidi)
          onNoteOn(newMidi)
        }
      }
    }
  }

  const handleTouchEnd = (e) => {
    e.preventDefault()
    const touches = e.changedTouches
    for (let i = 0; i < touches.length; i++) {
      const touch = touches[i]
      const midi = touchMapRef.current.get(touch.identifier)
      if (midi !== null && midi !== undefined) {
        onNoteOff(midi)
        touchMapRef.current.delete(touch.identifier)
      }
    }
  }

  const handleMouseDown = (e, midi) => {
    e.preventDefault()
    onNoteOn(midi)
  }

  const handleMouseUp = (e, midi) => {
    e.preventDefault()
    onNoteOff(midi)
  }

  const handleMouseLeave = (e) => {
    activeNotes.forEach(midi => onNoteOff(midi))
  }

  const renderWhiteKey = (midi, index) => {
    const isActive = activeNotes.includes(midi)
    const pos = keyPositions.get(midi)
    const keyboardKey = getKeyboardKeyForMidi(midi)
    const noteName = midiToNoteName(midi)
    const keyWidth = Math.max(1, whiteKeyWidth - 1)
    const keyHeight = Math.max(1, dimensions.height)

    return (
      <rect
        key={`white-${midi}`}
        x={pos?.x || index * whiteKeyWidth}
        y={0}
        width={keyWidth}
        height={keyHeight}
        fill={isActive ? toneColor : '#f8f8f8'}
        stroke={isActive ? toneColor : '#ccc'}
        strokeWidth={1}
        rx={4}
        style={{
          filter: isActive
            ? `drop-shadow(0 0 8px ${toneColor})`
            : 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
          transition: 'fill 0.05s, filter 0.05s',
          cursor: 'pointer'
        }}
        onMouseDown={(e) => handleMouseDown(e, midi)}
        onMouseUp={(e) => handleMouseUp(e, midi)}
        onMouseEnter={(e) => {
          if (e.buttons === 1) onNoteOn(midi)
        }}
        onMouseLeave={(e) => {
          if (e.buttons === 1) onNoteOff(midi)
        }}
      >
        <title>{noteName} {keyboardKey ? `(${keyboardKey})` : ''}</title>
      </rect>
    )
  }

  const renderBlackKey = (midi) => {
    const isActive = activeNotes.includes(midi)
    const pos = keyPositions.get(midi)
    const keyboardKey = getKeyboardKeyForMidi(midi)
    const noteName = midiToNoteName(midi)

    if (!pos) return null

    const width = Math.max(1, whiteKeyWidth * BLACK_KEY_WIDTH_RATIO)
    const height = Math.max(1, dimensions.height * BLACK_KEY_HEIGHT_RATIO)

    return (
      <rect
        key={`black-${midi}`}
        x={pos.x}
        y={0}
        width={width}
        height={height}
        fill={isActive ? toneColor : 'url(#blackKeyGradient)'}
        stroke={isActive ? toneColor : '#222'}
        strokeWidth={1}
        rx={3}
        style={{
          filter: isActive
            ? `drop-shadow(0 0 6px ${toneColor})`
            : 'drop-shadow(0 3px 6px rgba(0,0,0,0.5))',
          transition: 'fill 0.05s, filter 0.05s',
          cursor: 'pointer'
        }}
        onMouseDown={(e) => handleMouseDown(e, midi)}
        onMouseUp={(e) => handleMouseUp(e, midi)}
        onMouseEnter={(e) => {
          if (e.buttons === 1) onNoteOn(midi)
        }}
        onMouseLeave={(e) => {
          if (e.buttons === 1) onNoteOff(midi)
        }}
      >
        <title>{noteName} {keyboardKey ? `(${keyboardKey})` : ''}</title>
      </rect>
    )
  }

  const renderKeyLabels = (midi) => {
    if (isBlackKey(midi)) return null
    const isActive = activeNotes.includes(midi)
    const pos = keyPositions.get(midi)
    const keyboardKey = getKeyboardKeyForMidi(midi)
    const noteName = midiToNoteName(midi)

    if (!pos || !keyboardKey) return null

    return (
      <g key={`label-${midi}`} pointerEvents="none">
        <text
          x={pos.x + whiteKeyWidth / 2}
          y={dimensions.height - 50}
          textAnchor="middle"
          fill={isActive ? '#fff' : '#333'}
          fontSize="14"
          fontWeight="bold"
          style={{ userSelect: 'none' }}
        >
          {keyboardKey}
        </text>
        <text
          x={pos.x + whiteKeyWidth / 2}
          y={dimensions.height - 25}
          textAnchor="middle"
          fill={isActive ? '#fff' : '#888'}
          fontSize="11"
          style={{ userSelect: 'none' }}
        >
          {noteName}
        </text>
      </g>
    )
  }

  const viewbox = `0 0 ${Math.max(1, dimensions.width)} ${Math.max(1, dimensions.height)}`

  return (
    <div
      ref={containerRef}
      className="keyboard-container"
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        touchAction: 'none'
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onMouseLeave={handleMouseLeave}
    >
      <svg
        viewBox={viewbox}
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%' }}
      >
        <defs>
          <linearGradient id="blackKeyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#444" />
            <stop offset="50%" stopColor="#2a2a2a" />
            <stop offset="100%" stopColor="#1a1a1a" />
          </linearGradient>
        </defs>

        {whiteKeys.map((midi, i) => renderWhiteKey(midi, i))}
        {blackKeys.map(midi => renderBlackKey(midi))}
        {whiteKeys.map(midi => renderKeyLabels(midi))}
      </svg>
    </div>
  )
}
