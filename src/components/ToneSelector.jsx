import React from 'react'
import { TONES, TONE_ORDER } from '../audio/tones.js'

export default function ToneSelector({ currentTone, onToneChange }) {
  return (
    <div className="control-group">
      <label className="control-label">音色</label>
      <div className="tone-buttons">
        {TONE_ORDER.map(toneKey => {
          const tone = TONES[toneKey]
          const isActive = currentTone === toneKey
          return (
            <button
              key={toneKey}
              className={`tone-btn ${isActive ? 'active' : ''}`}
              style={{
                backgroundColor: isActive ? tone.color : 'transparent',
                borderColor: tone.color,
                color: isActive ? '#fff' : tone.color
              }}
              onClick={() => onToneChange(toneKey)}
            >
              {tone.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
