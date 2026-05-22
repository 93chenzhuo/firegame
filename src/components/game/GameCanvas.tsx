import { useEffect, useRef } from 'react'
import { GameEngine } from '../../game/GameEngine'
import { useGameStore } from '../../store/gameStore'

interface GameCanvasProps {
  onDamageFlash: (active: boolean) => void
  onHitMarker: () => void
  engineRef: React.MutableRefObject<GameEngine | null>
}

export default function GameCanvas({ onDamageFlash, onHitMarker, engineRef }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { screen } = useGameStore()

  useEffect(() => {
    if (!canvasRef.current || engineRef.current) return
    const engine = new GameEngine(canvasRef.current)
    engine.onDamageFlash = onDamageFlash
    engine.onHitMarker = onHitMarker
    engineRef.current = engine
  }, [])

  useEffect(() => {
    if (screen === 'PLAYING' && engineRef.current) {
      engineRef.current.start()
    }
  }, [screen])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        imageRendering: 'pixelated',
      }}
    />
  )
}
