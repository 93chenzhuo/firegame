import { useEffect } from 'react'
import { useGameStore } from './store/gameStore'
import GamePage from './pages/GamePage'

export default function App() {
  const setPointerLocked = useGameStore((s) => s.setPointerLocked)

  useEffect(() => {
    const onLock = () => setPointerLocked(true)
    const onUnlock = () => setPointerLocked(false)

    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) {
        onLock()
      } else {
        onUnlock()
      }
    })

    return () => {
      document.removeEventListener('pointerlockchange', onLock)
      document.removeEventListener('pointerlockchange', onUnlock)
    }
  }, [setPointerLocked])

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#3a2a15]">
      <GamePage />
    </div>
  )
}
