import { useEffect, useRef } from 'react'

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Runs draw(ctx, dt, time) on every animation frame. dt and time are in seconds.
// The canvas keeps a fixed logical size and stays sharp on high-density screens.
export default function useCanvasLoop(width, height, draw) {
  const canvasRef = useRef(null)
  const drawRef = useRef(draw)

  useEffect(() => {
    drawRef.current = draw
  })

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const ratio = window.devicePixelRatio || 1
    canvas.width = width * ratio
    canvas.height = height * ratio

    let frame
    let last = null
    function tick(now) {
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05)
      last = now
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      drawRef.current(ctx, dt, now / 1000)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [width, height])

  return canvasRef
}
