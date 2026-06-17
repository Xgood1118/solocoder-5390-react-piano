import React, { useRef, useEffect } from 'react'
import { audioEngine } from '../audio/AudioEngine.js'

export default function Spectrum({ toneColor }) {
  const canvasRef = useRef(null)
  const rafIdRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    let animationId

    const draw = () => {
      const width = canvas.width
      const height = canvas.height

      ctx.fillStyle = 'rgba(26, 26, 46, 0.3)'
      ctx.fillRect(0, 0, width, height)

      const freqData = audioEngine.getFrequencyData()
      if (freqData.length === 0) {
        animationId = requestAnimationFrame(draw)
        return
      }

      const barCount = 64
      const barWidth = width / barCount
      const dataStep = Math.floor(freqData.length / 2 / barCount)

      for (let i = 0; i < barCount; i++) {
        const dataIndex = i * dataStep
        const value = freqData[dataIndex]
        const barHeight = (value / 255) * height * 0.9

        const x = i * barWidth
        const y = height - barHeight

        const gradient = ctx.createLinearGradient(x, y, x, height)
        gradient.addColorStop(0, toneColor)
        gradient.addColorStop(1, toneColor + '66')

        ctx.fillStyle = gradient
        ctx.fillRect(x + 1, y, barWidth - 2, barHeight)

        ctx.fillStyle = toneColor + '33'
        ctx.fillRect(x + 1, height - barHeight, barWidth - 2, barHeight)
      }

      const timeData = audioEngine.getTimeDomainData()
      if (timeData.length > 0) {
        ctx.beginPath()
        ctx.strokeStyle = toneColor + 'aa'
        ctx.lineWidth = 2

        const sliceWidth = width / timeData.length
        let x = 0

        for (let i = 0; i < timeData.length; i++) {
          const v = timeData[i] / 128.0
          const y = (v * height) / 2

          if (i === 0) {
            ctx.moveTo(x, y)
          } else {
            ctx.lineTo(x, y)
          }

          x += sliceWidth
        }

        ctx.stroke()
      }

      animationId = requestAnimationFrame(draw)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * window.devicePixelRatio
      canvas.height = rect.height * window.devicePixelRatio
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio)
    }

    resize()
    draw()
    window.addEventListener('resize', resize)

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', resize)
    }
  }, [toneColor])

  return (
    <canvas
      ref={canvasRef}
      className="spectrum-canvas"
      style={{ width: '100%', height: '100%' }}
    />
  )
}
