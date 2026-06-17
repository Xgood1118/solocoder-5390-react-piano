import React from 'react'

export default function Controls({ numOctaves, onOctavesChange, sustainActive, onSustainToggle }) {
  return (
    <div className="control-group">
      <label className="control-label">设置</label>
      <div className="other-controls">
        <div className="octave-control">
          <span className="control-label-sm">八度范围</span>
          <div className="octave-buttons">
            {[1, 2, 3, 4, 5].map(num => (
              <button
                key={num}
                className={`octave-btn ${numOctaves === num ? 'active' : ''}`}
                onClick={() => onOctavesChange(num)}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        <button
          className={`sustain-btn ${sustainActive ? 'active' : ''}`}
          onClick={onSustainToggle}
        >
          {sustainActive ? '🎹 延音开' : '🎹 延音关'}
          <span className="sustain-hint">(空格)</span>
        </button>
      </div>
    </div>
  )
}
