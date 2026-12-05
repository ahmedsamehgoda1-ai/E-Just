import { useRef, useState } from 'react'
import useSaveHistory from './useSaveHistory'
import useCanvasLoop, { prefersReducedMotion } from './useCanvasLoop'
import SimSlider from './SimSlider'
import { dot, line, text } from './canvasShapes'
import './Simulation.css'
import './Waves.css'

const W = 640, H = 380
const LEFT = 24, RIGHT = 616
const LENGTH = 20 // metres of string shown
const SPEED = 10 // wave speed in m/s
const UNIT = 6 // pixels per unit of amplitude
const LANE1 = 56, LANE2 = 132, LANE3 = 268
const INK = '#243730', MUTED = '#7b877f', HAIR = '#e4e7dc'
const BLUE = '#3d6f99', OCHRE = '#bd7b34', GREEN = '#2f6b4f'
const speeds = [['Slow', 0.05], ['Medium', 0.15], ['Fast', 0.4]]

const toPx = (x) => LEFT + (x / LENGTH) * (RIGHT - LEFT)

const presets = [
  ['In phase', { f1: 2, f2: 2, A1: 3, A2: 3, phase: 0, opposite: false }],
  ['Cancel out', { f1: 2, f2: 2, A1: 3, A2: 3, phase: 180, opposite: false }],
  ['Standing wave', { f1: 2, f2: 2, A1: 3, A2: 3, phase: 0, opposite: true }],
  ['Beats', { f1: 4, f2: 4.5, A1: 3, A2: 3, phase: 0, opposite: false }],
]

function trace(ctx, midY, y) {
  for (let px = LEFT; px <= RIGHT; px += 2) {
    const value = midY - y(((px - LEFT) / (RIGHT - LEFT)) * LENGTH) * UNIT
    if (px === LEFT) ctx.moveTo(px, value)
    else ctx.lineTo(px, value)
  }
}

function curve(ctx, midY, y, color, width) {
  ctx.beginPath()
  trace(ctx, midY, y)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

// Soft shading between a curve and its baseline.
function shade(ctx, midY, y, color) {
  ctx.beginPath()
  trace(ctx, midY, y)
  ctx.lineTo(RIGHT, midY)
  ctx.lineTo(LEFT, midY)
  ctx.fillStyle = color
  ctx.fill()
}

function caption(ctx, value, x, y, color, align = 'left') {
  ctx.fillStyle = color
  ctx.font = 'italic 13px Georgia, "Times New Roman", serif'
  ctx.textAlign = align
  ctx.fillText(value, x, y)
}

function Wave({ name, color, frequency, setFrequency, amplitude, setAmplitude, children }) {
  return (
    <fieldset className="wave-panel" style={{ '--wave': color }}>
      <legend>{name}</legend>
      <p className="wave-length">λ = {(SPEED / frequency).toFixed(2)} m</p>
      <SimSlider label="Frequency" display={`${frequency} Hz`} ends={['1 Hz', '5 Hz']}
        min="1" max="5" step="0.5" value={frequency} onChange={setFrequency} />
      <SimSlider label="Amplitude" display={amplitude} ends={['small', 'large']}
        min="1" max="5" step="0.5" value={amplitude} onChange={setAmplitude} />
      {children}
    </fieldset>
  )
}

export default function WavesSuperposition() {
  const [f1, setF1] = useState(1)
  const [f2, setF2] = useState(2)
  const [A1, setA1] = useState(2)
  const [A2, setA2] = useState(2)
  const [phase, setPhase] = useState(0)
  const [opposite, setOpposite] = useState(false)
  const [probe, setProbe] = useState(7)
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [speed, setSpeed] = useState(0.15)
  useSaveHistory('WAVES', { f1, f2, A1, A2 })

  const standing = opposite && f1 === f2
  const dragging = useRef(false)
  const clock = useRef(0)
  const reading = useRef(null)

  const canvasRef = useCanvasLoop(W, H, (ctx, dt) => {
    if (playing) clock.current += dt * speed
    const t = clock.current
    const k1 = (2 * Math.PI * f1) / SPEED, k2 = (2 * Math.PI * f2) / SPEED
    const shift = (phase * Math.PI) / 180
    const y1 = (x) => A1 * Math.sin(k1 * x - 2 * Math.PI * f1 * t)
    const y2 = (x) => A2 * Math.sin(k2 * x + (opposite ? 1 : -1) * 2 * Math.PI * f2 * t + shift)
    const sum = (x) => y1(x) + y2(x)

    for (let x = 0; x <= LENGTH; x += 5) {
      line(ctx, toPx(x), 18, toPx(x), 348, HAIR, 1)
      text(ctx, `${x} m`, toPx(x), 368, { size: 10, color: MUTED, align: x === 0 ? 'left' : x === LENGTH ? 'right' : 'center' })
    }
    for (const mid of [LANE1, LANE2, LANE3]) line(ctx, LEFT, mid, RIGHT, mid, '#cdd4c6', 1)
    line(ctx, 0, 174, W, 174, HAIR, 1)

    curve(ctx, LANE1, y1, BLUE, 2)
    curve(ctx, LANE2, y2, OCHRE, 2)

    if (standing) {
      const envelope = (x) => {
        const angle = k1 * x + shift / 2
        return Math.hypot((A1 + A2) * Math.sin(angle), (A2 - A1) * Math.cos(angle))
      }
      shade(ctx, LANE3, envelope, 'rgba(47,107,79,.08)')
      shade(ctx, LANE3, (x) => -envelope(x), 'rgba(47,107,79,.08)')
    } else {
      shade(ctx, LANE3, sum, 'rgba(47,107,79,.12)')
    }
    curve(ctx, LANE3, sum, GREEN, 3)

    // Particles of the medium only move up and down.
    for (let x = 1; x < LENGTH; x++) dot(ctx, toPx(x), LANE3 - sum(x) * UNIT, 2.6, GREEN)

    // Nodes of a standing wave never move.
    if (standing && A1 === A2) {
      for (let n = 0; n <= 24; n++) {
        const x = (n * Math.PI - shift / 2) / k1
        if (x < 0 || x > LENGTH) continue
        dot(ctx, toPx(x), LANE3, 4.5, INK)
        dot(ctx, toPx(x), LANE3, 2.5, '#fcfbf7')
      }
    }

    const px = toPx(probe)
    const a = y1(probe), b = y2(probe)
    line(ctx, px, 18, px, 348, INK, 1, [2, 4])
    for (const [mid, value, color] of [[LANE1, a, BLUE], [LANE2, b, OCHRE], [LANE3, a + b, INK]]) {
      dot(ctx, px, mid - value * UNIT, 6, '#fcfbf7')
      dot(ctx, px, mid - value * UNIT, 4, color)
    }
    dot(ctx, px, 14, 5, INK)

    caption(ctx, 'first wave', LEFT + 4, 19, BLUE)
    caption(ctx, opposite ? 'second wave, travelling left' : 'second wave', LEFT + 4, 95, OCHRE)
    caption(ctx, standing ? 'together: a standing wave' : 'together', LEFT + 4, 197, GREEN)
    if (!opposite && f1 !== f2) caption(ctx, `beat frequency ${Math.abs(f1 - f2)} Hz`, RIGHT - 4, 197, MUTED, 'right')

    const [first, second, total] = reading.current.children
    first.textContent = a.toFixed(1)
    second.textContent = b.toFixed(1)
    total.textContent = (a + b).toFixed(1)
  })

  function moveProbe(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = ((event.clientX - rect.left) / rect.width) * W
    const x = ((px - LEFT) / (RIGHT - LEFT)) * LENGTH
    setProbe(Math.round(Math.min(Math.max(x, 0), LENGTH) * 10) / 10)
  }

  function apply(values) {
    setF1(values.f1)
    setF2(values.f2)
    setA1(values.A1)
    setA2(values.A2)
    setPhase(values.phase)
    setOpposite(values.opposite)
    clock.current = 0.1 / values.f1
    setPlaying(true)
  }

  function nudgeProbe(event) {
    const step = { ArrowLeft: -0.1, ArrowRight: 0.1 }[event.key]
    if (!step) return
    event.preventDefault()
    setProbe((value) => Math.round(Math.min(Math.max(value + step, 0), LENGTH) * 10) / 10)
  }

  return (
    <div className="sim">
      <div className="wave-toolbar">
        <div className="wave-segments" role="group" aria-label="Examples">
          {presets.map(([name, values]) => (
            <button key={name} type="button"
              aria-pressed={f1 === values.f1 && f2 === values.f2 && A1 === values.A1 && A2 === values.A2 && phase === values.phase && opposite === values.opposite}
              onClick={() => apply(values)}>{name}</button>
          ))}
        </div>
        <div className="wave-segments" role="group" aria-label="Playback">
          <button type="button" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
          {speeds.map(([name, value]) => (
            <button key={name} type="button" aria-pressed={speed === value} onClick={() => setSpeed(value)}>{name}</button>
          ))}
        </div>
      </div>

      <figure className="wave-stage">
        <canvas
          ref={canvasRef}
          style={{ aspectRatio: `${W} / ${H}` }}
          tabIndex={0}
          role="slider"
          aria-label="Probe position on two waves and their sum. Use the left and right arrow keys to move it."
          aria-valuemin={0}
          aria-valuemax={LENGTH}
          aria-valuenow={probe}
          aria-valuetext={`${probe.toFixed(1)} metres`}
          onKeyDown={nudgeProbe}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            dragging.current = true
            moveProbe(event)
          }}
          onPointerMove={(event) => { if (dragging.current) moveProbe(event) }}
          onPointerUp={() => { dragging.current = false }}
          onPointerCancel={() => { dragging.current = false }}
        />
        <figcaption>
          <span>At {probe.toFixed(1)} m</span>
          <span className="wave-sum" ref={reading}>
            <b style={{ color: BLUE }} />
            <b style={{ color: OCHRE }} />
            <b style={{ color: GREEN }} />
          </span>
          <span>drag to move</span>
        </figcaption>
      </figure>

      <div className="wave-panels">
        <Wave name="First wave" color={BLUE} frequency={f1} setFrequency={setF1} amplitude={A1} setAmplitude={setA1}>
          <p className="wave-hint">Both waves travel at v = {SPEED} m/s, so a higher frequency gives a shorter wavelength.</p>
        </Wave>
        <Wave name="Second wave" color={OCHRE} frequency={f2} setFrequency={setF2} amplitude={A2} setAmplitude={setA2}>
          <SimSlider label="Phase shift" display={`${phase}°`} ends={['0°', '360°']}
            min="0" max="360" step="15" value={phase} onChange={setPhase} />
          <div className="wave-segments" role="group" aria-label="Direction of the second wave">
            <button type="button" aria-pressed={!opposite} onClick={() => setOpposite(false)}>Travels right</button>
            <button type="button" aria-pressed={opposite} onClick={() => setOpposite(true)}>Travels left</button>
          </div>
        </Wave>
      </div>
    </div>
  )
}
