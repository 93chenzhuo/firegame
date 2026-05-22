import { useState, useRef, useCallback } from 'react'
import { useGameStore } from '../store/gameStore'
import { type GameEngine } from '../game/GameEngine'
import GameCanvas from '../components/game/GameCanvas'
import HUD from '../components/game/HUD'
import Crosshair from '../components/game/Crosshair'
import MainMenu from '../components/game/MainMenu'
import ResultScreen from '../components/game/ResultScreen'
import DamageOverlay from '../components/game/DamageOverlay'
import MiniMap from '../components/game/MiniMap'

export default function GamePage() {
  const [damageActive, setDamageActive] = useState(false)
  const [hitMarker, setHitMarker] = useState(false)
  const engineRef = useRef<GameEngine | null>(null)
  const { screen, isPointerLocked, setPointerLocked } = useGameStore()

  const handleDamageFlash = useCallback((active: boolean) => {
    setDamageActive(active)
  }, [])

  const handleHitMarker = useCallback(() => {
    setHitMarker(true)
    setTimeout(() => setHitMarker(false), 100)
  }, [])

  return (
    <div
      className="fixed inset-0 overflow-hidden bg-[#3a2a15] select-none"
      onMouseDown={() => {
        if (screen === 'PLAYING' && !isPointerLocked) {
          document.body.requestPointerLock()
        }
      }}
    >
      <GameCanvas
        onDamageFlash={handleDamageFlash}
        onHitMarker={handleHitMarker}
        engineRef={engineRef}
      />

      <HUD />
      <MiniMap engineRef={engineRef} />
      <MainMenu />
      {screen === 'PLAYING' && <Crosshair hitMarker={hitMarker} />}
      <DamageOverlay active={damageActive} />
      <ResultScreen engineRef={engineRef} />

      {screen === 'PLAYING' && !isPointerLocked && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 bg-[rgba(44,26,14,0.9)] border-2 border-[#f4a460] p-6 text-center font-['Press_Start_2P',_'Courier_New',monospace] text-[#f4a460] text-xs cursor-pointer"
          onClick={() => document.body.requestPointerLock()}>
          CLICK TO PLAY
        </div>
      )}


    </div>
  )
}
