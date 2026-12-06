import { useRef, useState } from 'react'
import useSaveHistory from './useSaveHistory'
import useCanvasLoop, { prefersReducedMotion } from './useCanvasLoop'
import SimSlider from './SimSlider'
import { approach, arrow, box, dot, line, text } from './canvasShapes'
import './Simulation.css'

const W = 640, H = 360
const OX = 50, OY = 310
const g = 9.81
const speeds = [0.5, 1, 2]
const ghostColors = ['#a78bfa', '#f472b6', '#38bdf8', '#fbbf24']

function path(v0, angle) {
  const rad = (angle * Math.PI) / 180
  const vx = v0 * Math.cos(rad)
  const vy = v0 * Math.sin(rad)
  return {
    v0, angle, rad, vx, vy,
    flight: (2 * vy) / g,
    range: (v0 ** 2 * Math.sin(2 * rad)) / g,
    height: vy ** 2 / (2 * g),
    at: (t) => [vx * t, vy * t - 0.5 * g * t ** 2],
  }
}

// Pixels per metre that fits every given path, using the same scale on both axes.
const fit = (paths) => Math.min(
  (W - OX - 70) / Math.max(...paths.map((p) => p.range), 1),
  (OY - 60) / Math.max(...paths.map((p) => p.height), 1),
)

function gridStep(scale) {
  const raw = 80 / scale
  const power = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].map((n) => n * power).find((n) => n >= raw)
}

function curve(ctx, shot, upTo, scale) {
  ctx.beginPath()
  for (let i = 0; i <= 80; i++) {
    const [x, y] = shot.at((upTo * i) / 80)
    if (i === 0) ctx.moveTo(OX + x * scale, OY - y * scale)
    else ctx.lineTo(OX + x * scale, OY - y * scale)
  }
  ctx.stroke()
}

export default function ProjectileMotion() {
  const [v0, setV0] = useState(20)
  const [angle, setAngle] = useState(45)
  const [speed, setSpeed] = useState(1)
  useSaveHistory('PROJECTILE', { v0, angle })

  const aim = path(v0, angle)
  const scene = useRef({
    shot: prefersReducedMotion() ? null : { ...path(20, 45), t: 0, landed: false },
    ghosts: [],
    particles: [],
    scale: fit([path(20, 45)]),
    recoil: 0,
  })

  const canvasRef = useCanvasLoop(W, H, (ctx, dt, time) => {
    const s = scene.current
    const shot = s.shot

    if (shot && !shot.landed) {
      shot.t = Math.min(shot.t + dt * speed, shot.flight)
      if (shot.t >= shot.flight) {
        shot.landed = true
        s.ghosts = [...s.ghosts.filter((p) => p.v0 !== shot.v0 || p.angle !== shot.angle), shot].slice(-4)
        for (let i = 0; i < 26; i++) {
          const direction = Math.PI * (0.1 + Math.random() * 0.8)
          const push = 30 + Math.random() * 90
          s.particles.push({ x: shot.range, dx: 0, dy: 0, vx: Math.cos(direction) * push, vy: -Math.sin(direction) * push, life: 1 })
        }
      }
    }

    s.scale = approach(s.scale, fit([aim, ...s.ghosts, ...(shot ? [shot] : [])]), dt, 5)
    s.recoil = approach(s.recoil, 0, dt, 7)
    const scale = s.scale
    const px = (x) => OX + x * scale
    const py = (y) => OY - y * scale

    // Sky, ground and grid
    const sky = ctx.createLinearGradient(0, 0, 0, OY)
    sky.addColorStop(0, '#dbeafe')
    sky.addColorStop(1, '#f8fbff')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, OY)
    ctx.fillStyle = '#c7d9bd'
    ctx.fillRect(0, OY, W, H - OY)
    line(ctx, 0, OY, W, OY, '#5f7d52', 2)
    const step = gridStep(scale)
    for (let x = step; px(x) < W - 10; x += step) {
      line(ctx, px(x), 20, px(x), OY, 'rgba(70,100,130,.12)', 1)
      text(ctx, `${x} m`, px(x), OY + 18, { size: 10 })
    }
    for (let y = step; py(y) > 20; y += step) {
      line(ctx, OX, py(y), W - 10, py(y), 'rgba(70,100,130,.12)', 1)
      text(ctx, `${y}`, OX - 24, py(y) + 4, { size: 10, align: 'right' })
    }

    // Earlier shots
    s.ghosts.forEach((ghost, i) => {
      if (ghost === shot) return
      ctx.strokeStyle = ghostColors[i % ghostColors.length]
      ctx.lineWidth = 1.5
      curve(ctx, ghost, ghost.flight, scale)
      dot(ctx, px(ghost.range), OY, 3.5, ghostColors[i % ghostColors.length])
      text(ctx, `${ghost.v0} m/s, ${ghost.angle}°`, px(ghost.at(ghost.flight / 2)[0]), py(ghost.height) - 6, { size: 10, color: '#475569' })
    })

    // Predicted path for the current sliders (moving dashes)
    const aimed = !shot || shot.v0 !== aim.v0 || shot.angle !== aim.angle
    if (aimed) {
      ctx.save()
      ctx.setLineDash([6, 7])
      ctx.lineDashOffset = -time * 30
      ctx.strokeStyle = '#64748b'
      ctx.lineWidth = 1.5
      curve(ctx, aim, aim.flight, scale)
      ctx.restore()
    }

    // The shot in flight
    if (shot) {
      const [x, y] = shot.at(shot.t)
      ctx.strokeStyle = '#2563eb'
      ctx.lineWidth = 3
      curve(ctx, shot, shot.t, scale)
      for (let t = 0.25; t < shot.t; t += Math.max(shot.flight / 14, 0.1)) {
        const [tx, ty] = shot.at(t)
        dot(ctx, px(tx), py(ty), 2.5, '#1d4ed8')
      }
      if (shot.t >= shot.flight / 2) {
        const peakX = px(shot.at(shot.flight / 2)[0]), peakY = py(shot.height)
        dot(ctx, peakX, peakY, 5, '#f59e0b')
        text(ctx, `H = ${shot.height.toFixed(1)} m`, peakX + 8, peakY - 9, { size: 11, align: 'left', color: '#92400e', bold: true })
      }
      const vy = shot.vy - g * shot.t
      if (!shot.landed) {
        const k = 1.7
        arrow(ctx, px(x), py(y), px(x) + shot.vx * k, py(y), '#059669', 2)
        arrow(ctx, px(x), py(y), px(x), py(y) - vy * k, '#ea580c', 2)
        arrow(ctx, px(x), py(y), px(x) + shot.vx * k, py(y) - vy * k, '#1e293b', 2)
      } else {
        const pulse = 8 + ((time * 14) % 14)
        ctx.beginPath()
        ctx.arc(px(shot.range), OY, pulse, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(5,150,105,${1 - (pulse - 8) / 14})`
        ctx.lineWidth = 2
        ctx.stroke()
        text(ctx, `R = ${shot.range.toFixed(1)} m`, Math.min(px(shot.range), W - 50), OY + 36, { color: '#065f46', bold: true })
      }
      dot(ctx, px(x), py(y), 7, '#dc2626')
      dot(ctx, px(x) - 2, py(y) - 2, 2.2, '#fecaca')

      box(ctx, W - 178, 12, 166, 82, 'rgba(255,255,255,.9)', 6, '#cbd5e1')
      ;[
        [`t = ${shot.t.toFixed(2)} s`, '#243730'],
        [`x = ${x.toFixed(1)} m    y = ${Math.max(y, 0).toFixed(1)} m`, '#243730'],
        [`vx = ${shot.vx.toFixed(1)} m/s`, '#047857'],
        [`vy = ${vy.toFixed(1)} m/s`, '#c2410c'],
      ].forEach(([value, color], i) => text(ctx, value, W - 168, 31 + i * 17, { color, size: 11.5, align: 'left', bold: true }))
    }

    // Cannon
    const back = s.recoil * 12
    ctx.save()
    ctx.translate(OX - Math.cos(aim.rad) * back, OY - 8 + Math.sin(aim.rad) * back)
    ctx.rotate(-aim.rad)
    box(ctx, -6, -7, 36, 14, '#334155', 4)
    ctx.restore()
    dot(ctx, OX, OY - 6, 9, '#64748b')
    dot(ctx, OX, OY - 6, 3, '#e2e8f0')
    if (s.recoil > 0.05) {
      dot(ctx, OX + Math.cos(aim.rad) * 36, OY - 8 - Math.sin(aim.rad) * 36, 16 * (1.2 - s.recoil), `rgba(251,146,60,${s.recoil})`)
    }

    // Dust where the ball lands
    s.particles = s.particles.filter((p) => p.life > 0)
    for (const p of s.particles) {
      p.life -= dt * 1.4
      p.vy += 220 * dt
      p.dx += p.vx * dt
      p.dy = Math.min(p.dy + p.vy * dt, 0)
      dot(ctx, px(p.x) + p.dx, OY + p.dy, 3 * Math.max(p.life, 0), `rgba(146,110,60,${Math.max(p.life, 0)})`)
    }
  })

  function launch() {
    scene.current.shot = { ...aim, t: 0, landed: false }
    scene.current.recoil = 1
  }

  function clear() {
    scene.current.ghosts = []
    scene.current.shot = null
  }

  // While a slider moves, drop the old shot so only the new aim is shown.
  function adjust(setter) {
    return (value) => {
      scene.current.shot = null
      setter(value)
    }
  }

  return (
    <div className="sim">
      <canvas ref={canvasRef} className="sim-canvas" style={{ aspectRatio: `${W} / ${H}` }} role="img"
        aria-label="A cannon launching a ball along a parabolic path, with velocity arrows and earlier shots for comparison" />
      <div className="sim-actions">
        <button type="button" className="primary" onClick={launch}>Launch</button>
        <button type="button" onClick={clear}>Clear trails</button>
        {speeds.map((option) => (
          <button key={option} type="button" aria-pressed={speed === option} onClick={() => setSpeed(option)}>{option}× time</button>
        ))}
      </div>
      <div className="sim-readout">
        <div><span>Range</span><strong>{aim.range.toFixed(2)} m</strong></div>
        <div><span>Max height</span><strong>{aim.height.toFixed(2)} m</strong></div>
        <div><span>Flight time</span><strong>{aim.flight.toFixed(2)} s</strong></div>
      </div>
      <div className="sim-controls">
        <SimSlider label="Initial speed v₀" display={`${v0} m/s`} ends={['5 m/s', '50 m/s']}
          min="5" max="50" value={v0} onChange={adjust(setV0)} onRelease={launch} />
        <SimSlider label="Launch angle θ" display={`${angle}°`} ends={['5°', '85°']}
          min="5" max="85" value={angle} onChange={adjust(setAngle)} onRelease={launch} />
      </div>
      <p className="sim-note">Let go of a slider to fire. The green arrow (horizontal velocity) never changes, while the orange arrow (vertical velocity) shrinks, flips and grows. Coloured trails keep your last shots so you can compare them. 45° gives the maximum range.</p>
    </div>
  )
}
