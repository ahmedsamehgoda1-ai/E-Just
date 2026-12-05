export function line(ctx, x1, y1, x2, y2, color, width = 1.5, dash = []) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.setLineDash(dash)
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.restore()
}

export function arrow(ctx, x1, y1, x2, y2, color, width = 2.5) {
  const length = Math.hypot(x2 - x1, y2 - y1)
  if (length < 3) return
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const head = Math.min(10, length)
  line(ctx, x1, y1, x2 - Math.cos(angle) * head * 0.7, y2 - Math.sin(angle) * head * 0.7, color, width)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x2, y2)
  ctx.lineTo(x2 - Math.cos(angle - 0.45) * head, y2 - Math.sin(angle - 0.45) * head)
  ctx.lineTo(x2 - Math.cos(angle + 0.45) * head, y2 - Math.sin(angle + 0.45) * head)
  ctx.fill()
}

export function text(ctx, value, x, y, { color = '#58665e', size = 12, align = 'center', bold = false } = {}) {
  ctx.fillStyle = color
  ctx.font = `${bold ? '600 ' : ''}${size}px "Segoe UI", Arial, sans-serif`
  ctx.textAlign = align
  ctx.fillText(value, x, y)
}

export function box(ctx, x, y, width, height, fill, radius = 6, stroke) {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
}

export function dot(ctx, x, y, radius, color) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

// Moves value toward target smoothly, independent of frame rate.
export const approach = (value, target, dt, speed = 10) => value + (target - value) * (1 - Math.exp(-speed * dt))
