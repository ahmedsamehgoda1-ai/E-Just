import { useRef, useState } from 'react'
import useSaveHistory from './useSaveHistory'
import useCanvasLoop, { prefersReducedMotion } from './useCanvasLoop'
import SimSlider from './SimSlider'
import { approach, arrow, box, dot, line, text } from './canvasShapes'
import './Simulation.css'

const W = 640, H = 340
const LEFT = 70, RIGHT = 390, TOP = 90, BOTTOM = 270
const MIDX = (LEFT + RIGHT) / 2, MIDY = (TOP + BOTTOM) / 2
const LOOP = 2 * (RIGHT - LEFT + BOTTOM - TOP)
const ELECTRONS = 38
const METER = { x: 520, y: 230, r: 105 }

// Point at distance d clockwise around the circuit, starting at the top-left corner.
function onLoop(d) {
  const wide = RIGHT - LEFT, tall = BOTTOM - TOP
  let s = ((d % LOOP) + LOOP) % LOOP
  if (s < wide) return [LEFT + s, TOP]
  s -= wide
  if (s < tall) return [RIGHT, TOP + s]
  s -= tall
  if (s < wide) return [RIGHT - s, BOTTOM]
  return [LEFT, BOTTOM - (s - wide)]
}

// Needle position on a logarithmic 1 mA to 3000 mA dial, from 0 to 1.
const dial = (milliamps) => Math.min(Math.max(Math.log10(Math.max(milliamps, 1)) / Math.log10(3000), 0), 1)
const dialAngle = (fraction) => Math.PI * (1.15 + fraction * 0.7)

export default function OhmsLaw() {
  const [V, setV] = useState(12)
  const [R, setR] = useState(100)
  const [closed, setClosed] = useState(true)
  const [paused, setPaused] = useState(prefersReducedMotion)
  useSaveHistory('OHM', { V, R })

  const current = closed ? (V / R) * 1000 : 0 // mA
  const power = closed ? ((V * V) / R) * 1000 : 0 // mW

  const scene = useRef({ offset: 0, speed: 0, needle: 0, needleSpeed: 0, heat: 0, lever: 0, sparks: [] })

  const canvasRef = useCanvasLoop(W, H, (ctx, frameTime, time) => {
    const s = scene.current
    const dt = paused ? 0 : frameTime

    // Drift speed uses a compressed scale so both 1 mA and 2400 mA are readable.
    const targetSpeed = closed ? 12 + 55 * Math.log10(1 + current) : 0
    s.speed = approach(s.speed, targetSpeed, frameTime, 6)
    s.offset -= s.speed * dt // electrons travel against conventional current
    s.heat = approach(s.heat, Math.min(Math.sqrt(power / 1000 / 20), 1), frameTime, 3)
    s.lever = approach(s.lever, closed ? 0 : 1, frameTime, 12)

    // Damped needle that overshoots a little before settling
    const target = closed ? dial(current) : 0
    for (let i = 0; i < 4; i++) {
      s.needleSpeed += ((target - s.needle) * 90 - s.needleSpeed * 9) * (frameTime / 4)
      s.needle += s.needleSpeed * (frameTime / 4)
    }

    // Wires
    ctx.strokeStyle = '#b45309'
    ctx.lineWidth = 12
    ctx.strokeRect(LEFT, TOP, RIGHT - LEFT, BOTTOM - TOP)
    ctx.strokeStyle = '#fde7c7'
    ctx.lineWidth = 8
    ctx.strokeRect(LEFT, TOP, RIGHT - LEFT, BOTTOM - TOP)

    // Electrons
    for (let i = 0; i < ELECTRONS; i++) {
      const [x, y] = onLoop(s.offset + (LOOP / ELECTRONS) * i)
      const jitter = Math.sin(time * 9 + i * 2.3) * (paused ? 0 : 1)
      const vertical = x === LEFT || x === RIGHT
      dot(ctx, x + (vertical ? jitter : 0), y + (vertical ? 0 : jitter), 3.6, '#1d4ed8')
    }

    // Resistor: glows and gives off heat as power rises
    if (s.heat > 0.02) {
      const glow = ctx.createRadialGradient(MIDX, TOP, 5, MIDX, TOP, 55 + s.heat * 55)
      glow.addColorStop(0, `rgba(255,120,20,${s.heat * 0.85})`)
      glow.addColorStop(1, 'rgba(255,120,20,0)')
      ctx.fillStyle = glow
      ctx.fillRect(MIDX - 120, 0, 240, TOP + 110)
    }
    box(ctx, MIDX - 55, TOP - 17, 110, 34, `rgb(${254}, ${Math.round(243 - s.heat * 150)}, ${Math.round(199 - s.heat * 170)})`, 8, '#92400e')
    ctx.strokeStyle = '#92400e'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(MIDX - 46, TOP)
    for (let i = 0; i < 9; i++) ctx.lineTo(MIDX - 40 + i * 10, TOP + (i % 2 === 0 ? -9 : 9))
    ctx.lineTo(MIDX + 46, TOP)
    ctx.stroke()
    text(ctx, `R = ${R} Ω`, MIDX, TOP + 36, { color: '#92400e', bold: true })

    if (!paused && Math.random() < s.heat * s.heat * 0.5) {
      s.sparks.push({ x: MIDX - 45 + Math.random() * 90, y: TOP - 20, life: 1, phase: Math.random() * 6 })
    }
    s.sparks = s.sparks.filter((p) => p.life > 0)
    for (const p of s.sparks) {
      p.life -= dt * 1.1
      p.y -= dt * 45
      const x = p.x + Math.sin(p.phase + p.life * 9) * 5
      line(ctx, x, p.y, x + Math.sin(p.phase + p.life * 12) * 4, p.y - 9, `rgba(234,88,12,${Math.max(p.life, 0) * 0.8})`, 2)
    }

    // Battery: long plate is positive
    box(ctx, LEFT - 22, MIDY - 24, 44, 48, '#fff', 0)
    line(ctx, LEFT - 22, MIDY - 18, LEFT + 22, MIDY - 18, '#1e3a8a', 4)
    line(ctx, LEFT - 11, MIDY - 6, LEFT + 11, MIDY - 6, '#1e3a8a', 7)
    line(ctx, LEFT - 22, MIDY + 6, LEFT + 22, MIDY + 6, '#1e3a8a', 4)
    line(ctx, LEFT - 11, MIDY + 18, LEFT + 11, MIDY + 18, '#1e3a8a', 7)
    text(ctx, '+', LEFT + 32, MIDY - 14, { color: '#dc2626', size: 16, bold: true })
    text(ctx, '−', LEFT + 32, MIDY + 24, { color: '#1e3a8a', size: 16, bold: true })
    text(ctx, `${V} V`, LEFT - 28, MIDY + 4, { color: '#1e3a8a', align: 'right', bold: true })

    // Switch on the bottom wire
    box(ctx, MIDX - 32, BOTTOM - 10, 64, 20, '#fff', 0)
    const lever = -s.lever * 0.7
    line(ctx, MIDX - 32, BOTTOM, MIDX - 32 + Math.cos(lever) * 64, BOTTOM + Math.sin(lever) * 64, '#334155', 5)
    dot(ctx, MIDX - 32, BOTTOM, 6, '#334155')
    dot(ctx, MIDX + 32, BOTTOM, 6, '#334155')
    text(ctx, closed ? 'switch closed' : 'switch open', MIDX, BOTTOM + 30, { size: 11 })

    // Conventional current direction
    if (closed) {
      const slide = (time * s.speed * (paused ? 0 : 0.35)) % 14
      arrow(ctx, RIGHT - 24, MIDY - 40 + slide, RIGHT - 24, MIDY + 20 + slide, '#dc2626', 2 + dial(current) * 4)
      text(ctx, 'I', RIGHT - 40, MIDY, { color: '#dc2626', size: 14, bold: true })
    }
    dot(ctx, LEFT + 4, 24, 3.6, '#1d4ed8')
    text(ctx, 'electrons (− to +)', LEFT + 14, 28, { align: 'left', size: 11 })
    arrow(ctx, LEFT + 130, 24, LEFT + 152, 24, '#dc2626')
    text(ctx, 'conventional current (+ to −)', LEFT + 160, 28, { align: 'left', size: 11 })

    // Ammeter
    const { x, y, r } = METER
    box(ctx, x - r - 6, y - r - 24, (r + 6) * 2, r + 80, '#f6f8f5', 10, '#cfd6d1')
    text(ctx, 'AMMETER (mA, log scale)', x, y - r - 7, { size: 10, bold: true })
    ctx.beginPath()
    ctx.arc(x, y, r - 20, dialAngle(0), dialAngle(1))
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 2
    ctx.stroke()
    for (const mark of [1, 10, 100, 1000, 3000]) {
      const a = dialAngle(dial(mark))
      line(ctx, x + Math.cos(a) * (r - 25), y + Math.sin(a) * (r - 25), x + Math.cos(a) * (r - 15), y + Math.sin(a) * (r - 15), '#475569', 2)
      text(ctx, `${mark}`, x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4) + 4, { size: 9.5 })
    }
    const needle = dialAngle(Math.min(Math.max(s.needle, -0.03), 1.03))
    line(ctx, x, y, x + Math.cos(needle) * (r - 28), y + Math.sin(needle) * (r - 28), '#dc2626', 3)
    dot(ctx, x, y, 7, '#334155')
    text(ctx, `${current.toFixed(current < 100 ? 2 : 0)} mA`, x, y + 36, { color: '#7f1d1d', size: 18, bold: true })
  })

  return (
    <div className="sim">
      <canvas ref={canvasRef} className="sim-canvas" style={{ aspectRatio: `${W} / ${H}` }} role="img"
        aria-label="A circuit with electrons flowing through a battery, switch and glowing resistor, next to an ammeter" />
      <div className="sim-actions">
        <button type="button" className="primary" onClick={() => setClosed(!closed)}>{closed ? 'Open switch' : 'Close switch'}</button>
        <button type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? 'Play' : 'Pause'}</button>
      </div>
      <div className="sim-readout">
        <div><span>Current I = V/R</span><strong>{current.toFixed(2)} mA</strong></div>
        <div><span>Power P = V²/R</span><strong>{power.toFixed(2)} mW</strong></div>
      </div>
      <div className="sim-controls">
        <SimSlider label="Voltage V" display={`${V} V`} ends={['1 V', '24 V']} min="1" max="24" value={V} onChange={setV} />
        <SimSlider label="Resistance R" display={`${R} Ω`} ends={['10 Ω', '1000 Ω']} min="10" max="1000" step="10" value={R} onChange={setR} />
      </div>
      <p className="sim-note">Raise the voltage or lower the resistance and the electrons speed up, the ammeter swings higher and the resistor heats up. Open the switch to break the circuit. Electron speed is shown on a compressed scale.</p>
    </div>
  )
}
