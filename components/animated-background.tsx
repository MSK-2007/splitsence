"use client"

import { useEffect, useRef } from "react"

export function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animationId: number

    const resizeCanvas = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    resizeCanvas()

    let time = 0
    const animate = () => {
      time += 0.001

      // Create gradient background
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
      gradient.addColorStop(0, `hsl(240, 50%, ${15 + Math.sin(time) * 5}%)`)
      gradient.addColorStop(0.5, `hsl(200, 60%, ${20 + Math.cos(time * 0.5) * 5}%)`)
      gradient.addColorStop(1, `hsl(260, 50%, ${15 + Math.sin(time * 0.7) * 5}%)`)

      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Draw animated circles
      for (let i = 0; i < 3; i++) {
        const x = canvas.width * (0.25 + i * 0.25)
        const y = canvas.height * 0.5 + Math.sin(time * 0.5 + i) * 100
        const radius = 100 + Math.sin(time + i) * 20

        ctx.fillStyle = `rgba(100, 200, 255, ${0.05 + Math.sin(time * 0.3 + i) * 0.05})`
        ctx.beginPath()
        ctx.arc(x, y, radius, 0, Math.PI * 2)
        ctx.fill()
      }

      animationId = requestAnimationFrame(animate)
    }

    animate()
    window.addEventListener("resize", resizeCanvas)

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener("resize", resizeCanvas)
    }
  }, [])

  return <canvas ref={canvasRef} className="fixed top-0 left-0 w-full h-full block" />
}
