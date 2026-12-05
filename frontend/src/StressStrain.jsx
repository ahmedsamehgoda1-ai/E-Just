import { useRef, useState } from 'react'
import useSaveHistory from './useSaveHistory'
import useCanvasLoop, { prefersReducedMotion } from './useCanvasLoop'
import SimSlider from './SimSlider'
import { approach, arrow, box, dot, line, text } from './canvasShapes'
import './Simulation.css'

const W = 640, H = 360
const MAX_STRAIN = 0.015
const YIELD_STRAIN = 0.008
const MAX_STRESS = 400 * 1000 * MAX_STRAIN // MPa at the stiffest setting
const GRAPH = { x: 300, y: 310, w: 315, h: 265 }
const SPECIMEN = { x: 125, top: 72, length: 150 }
const STRETCH = 4500 // pixels per unit strain, exaggerated so it can be seen

// E in GPa gives stress in MPa.
const stressAt = (E, strain) => E * 1000 * strain
const graphX = (strain) => GRAPH.x + (strain / MAX_STRAIN) * GRAPH.w
const graphY = (stress) => GRAPH.y - (stress / MAX_STRESS) * GRAPH.h

export default function StressStrain() {
  const [E, setE] = useState(200)
  const [strain, setStrain] = useState(0.005)
  const [cycling, setCycling] = useState(() => !prefersReducedMotion())
  const [adjusting, setAdjusting] = useState(false)
  useSaveHistory('STRESS_STRAIN', { E, strain })
  const stress = stressAt(E, strain).toFixed(2)

  const scene = useRef({ phase: 0, strain: 0, E: 200, flow: 0 })

  const canvasRef = useCanvasLoop(W, H, (ctx, dt, time) => {
    const s = scene.current
    s.E = approach(s.E, E, dt, 10)

    // While cycling, load from zero up to the chosen strain and back again.
    if (cycling && !adjusting) {
      s.phase += dt * 1.5
      s.strain = approach(s.strain, (strain * (1 - Math.cos(s.phase))) / 2, dt, 25)
    } else {
      s.phase = Math.PI
      s.strain = approach(s.strain, strain, dt, 12)
    }
    const live = s.strain
    const sigma = stressAt(s.E, live)
    const load = sigma / MAX_STRESS
    const yielded = live > YIELD_STRAIN
    s.flow += dt * (10 + load * 40)

    // Testing machine frame
    const { x, top, length } = SPECIMEN
    const bottom = top + length + live * STRETCH
    line(ctx, 40, 22, 40, 338, '#94a3b8', 8)
    line(ctx, 210, 22, 210, 338, '#94a3b8', 8)
    box(ctx, 30, 14, 190, 18, '#475569', 4)
    box(ctx, 30, 332, 190, 18, '#475569', 4)
    line(ctx, x, 32, x, top - 24, '#64748b', 10)

    // Specimen narrows as it stretches and changes colour with stress
    const neck = 21 - live * 520
    const color = `hsl(${215 - Math.min(load * 2, 1) * 205}, 72%, ${52 + (yielded ? Math.sin(time * 9) * 8 : 0)}%)`
    ctx.beginPath()
    ctx.moveTo(x - 34, top)
    ctx.lineTo(x + 34, top)
    ctx.bezierCurveTo(x + 34, top + 22, x + neck, top + 18, x + neck, top + 40)
    ctx.lineTo(x + neck, bottom - 40)
    ctx.bezierCurveTo(x + neck, bottom - 18, x + 34, bottom - 22, x + 34, bottom)
    ctx.lineTo(x - 34, bottom)
    ctx.bezierCurveTo(x - 34, bottom - 22, x - neck, bottom - 18, x - neck, bottom - 40)
    ctx.lineTo(x - neck, top + 40)
    ctx.bezierCurveTo(x - neck, top + 18, x - 34, top + 22, x - 34, top)
    ctx.fillStyle = color
    ctx.fill()

    // Gauge marks spread apart with strain
    for (let i = 0; i <= 5; i++) {
      const y = top + 40 + ((bottom - top - 80) / 5) * i
      line(ctx, x - neck + 3, y, x + neck - 3, y, 'rgba(255,255,255,.85)', 1.5)
    }

    // Grips
    box(ctx, x - 48, top - 24, 96, 26, '#334155', 5)
    box(ctx, x - 48, bottom - 2, 96, 26, '#334155', 5)
    line(ctx, x, bottom + 24, x, 332, '#64748b', 10)

    // Pulling force
    const pull = load * 55
    if (live > 0.0002) {
      arrow(ctx, x + 62, top, x + 62, top - 6 - pull, '#dc2626', 3)
      arrow(ctx, x + 62, bottom, x + 62, bottom + 6 + pull, '#dc2626', 3)
      text(ctx, 'F', x + 76, bottom + 14, { color: '#dc2626', bold: true })
    }
    // Original length marker
    line(ctx, 52, top, 74, top, '#64748b', 1)
    line(ctx, 52, top + length, 74, top + length, '#64748b', 1, [3, 3])
    line(ctx, 52, bottom, 74, bottom, '#dc2626', 1.5)
    text(ctx, 'ΔL', 62, bottom + 15, { color: '#dc2626', size: 11, bold: true })

    // Graph: elastic and beyond-yield zones
    const yieldX = graphX(YIELD_STRAIN)
    box(ctx, GRAPH.x, GRAPH.y - GRAPH.h, yieldX - GRAPH.x, GRAPH.h, '#f0f7ee', 0)
    box(ctx, yieldX, GRAPH.y - GRAPH.h, GRAPH.x + GRAPH.w - yieldX, GRAPH.h, '#fdf3e4', 0)
    text(ctx, 'elastic', (GRAPH.x + yieldX) / 2, GRAPH.y - GRAPH.h - 8, { size: 11, color: '#3e6653' })
    text(ctx, 'beyond yield', (yieldX + GRAPH.x + GRAPH.w) / 2, GRAPH.y - GRAPH.h - 8, { size: 11, color: '#a16207' })
    for (let value = 0; value <= MAX_STRESS; value += 1500) {
      line(ctx, GRAPH.x, graphY(value), GRAPH.x + GRAPH.w, graphY(value), 'rgba(60,90,70,.12)', 1)
      text(ctx, `${value}`, GRAPH.x - 7, graphY(value) + 4, { size: 10, align: 'right' })
    }
    for (const value of [0, 0.005, 0.01, 0.015]) text(ctx, `${value}`, graphX(value), GRAPH.y + 16, { size: 10 })
    line(ctx, GRAPH.x, GRAPH.y - GRAPH.h, GRAPH.x, GRAPH.y, '#374151', 1.5)
    line(ctx, GRAPH.x, GRAPH.y, GRAPH.x + GRAPH.w, GRAPH.y, '#374151', 1.5)
    text(ctx, 'Strain ε', GRAPH.x + GRAPH.w / 2, GRAPH.y + 36)
    ctx.save()
    ctx.translate(250, GRAPH.y - GRAPH.h / 2)
    ctx.rotate(-Math.PI / 2)
    text(ctx, 'Stress σ (MPa)', 0, 0)
    ctx.restore()

    // Reference line, dashed where σ = Eε no longer describes a real material
    const yieldY = graphY(stressAt(s.E, YIELD_STRAIN))
    line(ctx, GRAPH.x, GRAPH.y, yieldX, yieldY, '#93b4d8', 2)
    line(ctx, yieldX, yieldY, graphX(MAX_STRAIN), graphY(stressAt(s.E, MAX_STRAIN)), '#93b4d8', 2, [6, 6])
    dot(ctx, yieldX, yieldY, 5, '#f59e0b')
    text(ctx, 'yield point', yieldX + 4, yieldY + 18, { size: 11, align: 'left', color: '#92400e' })

    // Loaded part with energy stored under it
    const curX = graphX(live), curY = graphY(sigma)
    ctx.beginPath()
    ctx.moveTo(GRAPH.x, GRAPH.y)
    ctx.lineTo(curX, curY)
    ctx.lineTo(curX, GRAPH.y)
    ctx.fillStyle = 'rgba(37,99,235,.18)'
    ctx.fill()
    ctx.save()
    ctx.setLineDash([10, 6])
    ctx.lineDashOffset = -s.flow
    ctx.strokeStyle = '#1d4ed8'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(GRAPH.x, GRAPH.y)
    ctx.lineTo(curX, curY)
    ctx.stroke()
    ctx.restore()
    line(ctx, curX, curY, curX, GRAPH.y, '#94a3b8', 1, [4, 4])
    line(ctx, GRAPH.x, curY, curX, curY, '#94a3b8', 1, [4, 4])
    const halo = 9 + Math.sin(time * 6) * 2.5
    dot(ctx, curX, curY, halo, 'rgba(220,38,38,.22)')
    dot(ctx, curX, curY, 6, '#dc2626')

    box(ctx, GRAPH.x + 12, GRAPH.y - GRAPH.h + 10, 140, 44, 'rgba(255,255,255,.92)', 6, '#cbd5e1')
    text(ctx, `σ = ${sigma.toFixed(0)} MPa`, GRAPH.x + 22, GRAPH.y - GRAPH.h + 28, { align: 'left', color: '#7f1d1d', bold: true })
    text(ctx, `ε = ${live.toFixed(4)}`, GRAPH.x + 22, GRAPH.y - GRAPH.h + 46, { align: 'left', color: '#243730', bold: true })
    if (yielded) text(ctx, 'Past yield: permanent deformation', GRAPH.x + GRAPH.w - 8, GRAPH.y - 12, { size: 11, align: 'right', color: '#b45309', bold: true })
  })

  return (
    <div className="sim">
      <canvas ref={canvasRef} className="sim-canvas" style={{ aspectRatio: `${W} / ${H}` }} role="img"
        aria-label="A specimen being stretched in a testing machine beside its stress-strain graph" />
      <div className="sim-actions">
        <button type="button" className="primary" onClick={() => { scene.current.phase = 0; scene.current.strain = 0; setCycling(true) }}>Run test from zero</button>
        <button type="button" aria-pressed={!cycling} onClick={() => setCycling(!cycling)}>{cycling ? 'Hold load' : 'Holding load'}</button>
      </div>
      <div className="sim-readout">
        <div><span>Stress at chosen strain (σ = Eε)</span><strong>{stress} MPa</strong></div>
        <div><span>Chosen strain ε</span><strong>{strain.toFixed(4)}</strong></div>
        <div><span>Young’s modulus E</span><strong>{E} GPa</strong></div>
      </div>
      <div className="sim-controls">
        <SimSlider label="Young’s modulus E" display={`${E} GPa`} ends={['less stiff', 'stiffer']}
          min="50" max="400" value={E} onChange={setE} />
        <SimSlider label="Strain ε" display={strain.toFixed(4)} ends={['0', '0.014']}
          min="0" max="0.014" step="0.0001" value={strain}
          onChange={(value) => { setAdjusting(true); setStrain(value) }}
          onRelease={() => setAdjusting(false)} />
      </div>
      <p className="sim-note">The machine loads the specimen up to your chosen strain and back. A stiffer material gives a steeper line, so the same stretch needs more stress. The stretching is exaggerated, and past the yield point the straight line is only an idealisation (shown dashed).</p>
    </div>
  )
}
