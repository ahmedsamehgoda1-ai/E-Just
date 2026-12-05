import { useRef, useState } from 'react'
import useSaveHistory from './useSaveHistory'
import useCanvasLoop, { prefersReducedMotion } from './useCanvasLoop'
import SimSlider from './SimSlider'
import { approach, arrow, box, line, text } from './canvasShapes'
import './Simulation.css'

const W = 640, H = 360
const MASS = 1 // kg
const WALL = 40, CENTER = 340, PX_PER_M = 110, FLOOR = 160, BLOCK = 56
const GRAPH = { left: 44, right: 500, mid: 275, half: 58 }
const WINDOW = 6 // seconds shown on the graph

export default function HooksLaw() {
  const [k, setK] = useState(50)
  const [displacement, setDisplacement] = useState(100)
  const [held, setHeld] = useState(prefersReducedMotion)
  const [friction, setFriction] = useState(true)
  useSaveHistory('HOOKE', { k, displacement })

  const pull = displacement / 100
  const force = (k * pull).toFixed(2)
  const period = (2 * Math.PI * Math.sqrt(MASS / k)).toFixed(2)

  const motion = useRef({ x: 1, v: 0, t: 0, trace: [] })
  const dragging = useRef(false)

  const canvasRef = useCanvasLoop(W, H, (ctx, dt) => {
    const m = motion.current

    if (held) {
      m.x = approach(m.x, pull, dt, 14)
      m.v = 0
    } else {
      const damping = friction ? 0.18 : 0
      const step = dt / 20
      for (let i = 0; i < 20; i++) {
        m.v += (-(k / MASS) * m.x - damping * m.v) * step
        m.x += m.v * step
      }
    }
    m.t += dt
    m.trace.push([m.t, m.x])
    while (m.trace.length && m.t - m.trace[0][0] > WINDOW) m.trace.shift()

    const blockX = CENTER + m.x * PX_PER_M
    const blockY = FLOOR - BLOCK

    // Wall and floor
    box(ctx, WALL - 14, 50, 14, FLOOR - 50, '#8b9790', 2)
    for (let y = 56; y < FLOOR; y += 12) line(ctx, WALL - 14, y + 8, WALL - 2, y - 4, '#cfd6d1', 1)
    line(ctx, WALL - 14, FLOOR, W - 20, FLOOR, '#8b9790', 2)

    // Equilibrium and amplitude markers
    line(ctx, CENTER, 38, CENTER, FLOOR + 6, '#9aa8a0', 1, [5, 5])
    text(ctx, 'equilibrium  x = 0', CENTER, FLOOR + 20, { size: 11 })
    for (const side of [-1, 1]) {
      const mark = CENTER + side * pull * PX_PER_M
      if (pull > 0.15) line(ctx, mark, FLOOR - 8, mark, FLOOR + 6, '#c9a227', 2)
    }

    // Spring: coil colour warms up as it is stretched or compressed
    const start = WALL, end = blockX - BLOCK / 2, springY = FLOOR - BLOCK / 2
    const strain = Math.min(Math.abs(m.x) / 2, 1)
    const coils = 16
    ctx.strokeStyle = `hsl(${210 - strain * 200}, 70%, 45%)`
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(start, springY)
    ctx.lineTo(start + 8, springY)
    const span = end - start - 16
    for (let i = 0; i < coils; i++) {
      const x = start + 8 + (span / coils) * (i + 0.5)
      ctx.lineTo(x, springY + (i % 2 === 0 ? -16 : 16))
    }
    ctx.lineTo(end - 8, springY)
    ctx.lineTo(end, springY)
    ctx.stroke()

    // Motion blur behind a fast block
    if (!held && Math.abs(m.v) > 0.5) {
      for (let i = 3; i >= 1; i--) {
        ctx.globalAlpha = 0.07 * (4 - i)
        box(ctx, blockX - m.v * i * 5 - BLOCK / 2, blockY, BLOCK, BLOCK, '#2563eb')
      }
      ctx.globalAlpha = 1
    }
    box(ctx, blockX - BLOCK / 2, blockY, BLOCK, BLOCK, '#2563eb')
    text(ctx, '1 kg', blockX, blockY + BLOCK / 2 + 4, { color: '#fff', bold: true })

    // Live restoring force and velocity
    const live = -k * m.x
    const forceLength = Math.sign(live) * Math.sqrt(Math.abs(live)) * 7
    arrow(ctx, blockX, blockY - 16, blockX + forceLength, blockY - 16, '#dc2626', 3.5)
    arrow(ctx, blockX, blockY - 36, blockX + m.v * 5, blockY - 36, '#059669', 2.5)
    text(ctx, `Force ${live.toFixed(1)} N`, 56, 24, { color: '#dc2626', align: 'left', bold: true })
    text(ctx, `Velocity ${m.v.toFixed(2)} m/s`, 200, 24, { color: '#059669', align: 'left', bold: true })
    text(ctx, `x = ${m.x.toFixed(2)} m`, 380, 24, { color: '#243730', align: 'left', bold: true })
    if (held) text(ctx, 'HELD: press Release or drag the block', W - 20, 44, { color: '#a16207', align: 'right', size: 11 })

    // Position-time graph
    const { left, right, mid, half } = GRAPH
    box(ctx, left, mid - half - 8, right - left, half * 2 + 16, '#f6f8f5', 4)
    line(ctx, left, mid, right, mid, '#cfd6d1', 1)
    text(ctx, '+2 m', left - 6, mid - half + 4, { size: 10, align: 'right' })
    text(ctx, '0', left - 6, mid + 4, { size: 10, align: 'right' })
    text(ctx, '−2 m', left - 6, mid + half + 4, { size: 10, align: 'right' })
    text(ctx, `Position over the last ${WINDOW} s`, left, mid - half - 15, { size: 11, align: 'left' })
    ctx.strokeStyle = '#2563eb'
    ctx.lineWidth = 2
    ctx.beginPath()
    m.trace.forEach(([t, x], i) => {
      const px = right - ((m.t - t) / WINDOW) * (right - left)
      const py = mid - (x / 2) * half
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    })
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(right, mid - (m.x / 2) * half, 4, 0, Math.PI * 2)
    ctx.fillStyle = '#2563eb'
    ctx.fill()

    // Energy bars
    const spring = 0.5 * k * m.x ** 2
    const kinetic = 0.5 * MASS * m.v ** 2
    const full = Math.max(0.5 * k * Math.max(pull, Math.abs(m.x)) ** 2, spring + kinetic, 0.001)
    const base = mid + half + 8, tall = half * 2
    ;[[spring, 'Spring', '#d97706', 540], [kinetic, 'Kinetic', '#059669', 590]].forEach(([value, label, color, x]) => {
      box(ctx, x - 14, base - tall, 28, tall, '#eef1ec', 3)
      const h = (value / full) * tall
      box(ctx, x - 14, base - h, 28, h, color, 3)
      text(ctx, label, x, base + 15, { size: 11 })
      text(ctx, `${value.toFixed(1)} J`, x, base - tall - 7, { size: 11 })
    })
  })

  function toCanvas(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: ((event.clientX - rect.left) / rect.width) * W, y: ((event.clientY - rect.top) / rect.height) * H }
  }

  function dragTo(x) {
    setDisplacement(Math.round(Math.min(Math.max((x - CENTER) / PX_PER_M, 0), 2) * 100))
  }

  function onPointerDown(event) {
    const point = toCanvas(event)
    const blockX = CENTER + motion.current.x * PX_PER_M
    if (Math.abs(point.x - blockX) > BLOCK || point.y < FLOOR - BLOCK - 20 || point.y > FLOOR + 10) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragging.current = true
    setHeld(true)
    dragTo(point.x)
  }

  function onPointerEnd() {
    if (!dragging.current) return
    dragging.current = false
    setHeld(false)
  }

  function release() {
    motion.current.x = pull
    motion.current.v = 0
    setHeld(false)
  }

  return (
    <div className="sim">
      <canvas
        ref={canvasRef}
        className="sim-canvas draggable"
        style={{ aspectRatio: `${W} / ${H}` }}
        role="img"
        aria-label="A block on a spring oscillating, with force and velocity arrows, a position graph and energy bars"
        onPointerDown={onPointerDown}
        onPointerMove={(event) => { if (dragging.current) dragTo(toCanvas(event).x) }}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      />
      <div className="sim-actions">
        <button type="button" className="primary" onClick={release}>Release</button>
        <button type="button" aria-pressed={held} onClick={() => setHeld(true)}>Pull and hold</button>
        <button type="button" aria-pressed={friction} onClick={() => setFriction(!friction)}>Friction {friction ? 'on' : 'off'}</button>
      </div>
      <div className="sim-readout">
        <div><span>Force to hold at x (F = kx)</span><strong>{force} N</strong></div>
        <div><span>Pull x</span><strong>{pull.toFixed(2)} m</strong></div>
        <div><span>Period T = 2π√(m/k)</span><strong>{period} s</strong></div>
      </div>
      <div className="sim-controls">
        <SimSlider label="Spring constant k" display={`${k} N/m`} ends={['soft', 'stiff']}
          min="5" max="200" value={k} onChange={setK} />
        <SimSlider label="Displacement x" display={`${pull.toFixed(2)} m`} ends={['0 m', '2.00 m']}
          min="0" max="200" value={displacement}
          onChange={(value) => { setHeld(true); setDisplacement(value) }}
          onRelease={() => setHeld(false)} />
      </div>
      <p className="sim-note">Drag the block or move the displacement slider, then let go. The red arrow is the restoring force: it always points back to equilibrium and grows with distance. Watch energy swap between the spring and the moving mass.</p>
    </div>
  )
}
