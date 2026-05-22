import { useEffect, useRef } from 'react'
import { useGameStore } from '../../store/gameStore'
import { type GameEngine } from '../../game/GameEngine'
import { CELL_SIZE } from '../../game/constants'

interface MiniMapProps {
  engineRef: React.MutableRefObject<GameEngine | null>
}

const PADDING = 6
const CELL_PX = 3

export default function MiniMap({ engineRef }: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)
  const maze = useGameStore((s) => s.maze)
  const screen = useGameStore((s) => s.screen)

  useEffect(() => {
    if (screen !== 'PLAYING' || !maze || !canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingEnabled = false

    const gridW = maze.width
    const gridH = maze.height
    const mapW = gridW * CELL_PX
    const mapH = gridH * CELL_PX

    canvas.width = mapW + PADDING * 2
    canvas.height = mapH + PADDING * 2

    const offScreen = document.createElement('canvas')
    offScreen.width = canvas.width
    offScreen.height = canvas.height
    const osCtx = offScreen.getContext('2d')!
    osCtx.imageSmoothingEnabled = false

    osCtx.fillStyle = '#1a0e04'
    osCtx.fillRect(0, 0, offScreen.width, offScreen.height)

    for (let z = 0; z < gridH; z++) {
      for (let x = 0; x < gridW; x++) {
        const px = PADDING + x * CELL_PX
        const py = PADDING + z * CELL_PX
        if (maze.grid[z][x] === 1) {
          osCtx.fillStyle = '#8a6a3a'
          osCtx.fillRect(px, py, CELL_PX, CELL_PX)
          osCtx.fillStyle = '#7a5a2a'
          osCtx.fillRect(px + 1, py + 1, CELL_PX - 2, CELL_PX - 2)
        } else {
          osCtx.fillStyle = '#3a2a15'
          osCtx.fillRect(px, py, CELL_PX, CELL_PX)
        }
      }
    }

    const drawFrame = () => {
      const engine = engineRef.current
      if (!engine) return

      ctx.drawImage(offScreen, 0, 0)

      const { playerX, playerZ, playerYaw, enemies } = engine.mapEntities
      const worldToCanvasX = (wx: number) => PADDING + (wx / CELL_SIZE) * CELL_PX
      const worldToCanvasY = (wz: number) => PADDING + (wz / CELL_SIZE) * CELL_PX

      for (const e of enemies) {
        if (!e.alive) continue
        const ex = worldToCanvasX(e.x)
        const ey = worldToCanvasY(e.z)
        ctx.fillStyle = '#ff3333'
        ctx.fillRect(ex - 2, ey - 2, 4, 4)
      }

      const px = worldToCanvasX(playerX)
      const py = worldToCanvasY(playerZ)
      ctx.fillStyle = '#44ff44'
      ctx.beginPath()
      ctx.arc(px, py, 3, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#22cc22'
      const tipX = px - Math.sin(playerYaw) * 6
      const tipY = py - Math.cos(playerYaw) * 6
      ctx.beginPath()
      ctx.moveTo(tipX, tipY)
      ctx.lineTo(px + Math.cos(playerYaw) * 3, py + Math.sin(playerYaw) * 3)
      ctx.lineTo(px - Math.cos(playerYaw) * 3, py - Math.sin(playerYaw) * 3)
      ctx.fill()

      animRef.current = requestAnimationFrame(drawFrame)
    }

    animRef.current = requestAnimationFrame(drawFrame)

    return () => {
      cancelAnimationFrame(animRef.current)
    }
  }, [screen, maze])

  if (!maze) return null

  const gridW = maze.width
  const gridH = maze.height
  const canvasW = gridW * CELL_PX + PADDING * 2
  const canvasH = gridH * CELL_PX + PADDING * 2

  return (
    <div
      className="absolute top-3 right-3 z-40 border-2 border-[#f4a460] bg-[#1a0e04]"
      style={{ fontFamily: "'Press Start 2P', 'Courier New', monospace" }}
    >
      <div className="bg-[#2a1a0a] px-2 py-0.5 text-[#f4a460] text-[7px] text-center tracking-wider border-b border-[#6b4a2a]">
        小地图
      </div>
      <canvas
        ref={canvasRef}
        width={canvasW}
        height={canvasH}
        style={{ display: 'block', imageRendering: 'pixelated', width: canvasW, height: canvasH }}
      />
    </div>
  )
}
