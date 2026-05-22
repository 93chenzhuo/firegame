import { useEffect, useRef } from 'react'
import { useGameStore } from '../../store/gameStore'
import { type GameEngine } from '../../game/GameEngine'

interface ResultScreenProps {
  engineRef: React.MutableRefObject<GameEngine | null>
}

export default function ResultScreen({ engineRef }: ResultScreenProps) {
  const { screen, result, player, resetGame, setScreen } = useGameStore()
  const audioPlayed = useRef(false)

  useEffect(() => {
    if (screen === 'GAME_OVER') {
      document.exitPointerLock()
      if (!audioPlayed.current && engineRef.current) {
        audioPlayed.current = true
        if (result === 'WIN') {
          setTimeout(() => engineRef.current?.audio?.playWin?.(), 100)
        } else {
          setTimeout(() => engineRef.current?.audio?.playLose?.(), 100)
        }
      }
    } else {
      audioPlayed.current = false
    }
  }, [screen, result])

  if (screen !== 'GAME_OVER') return null

  const isWin = result === 'WIN'

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[rgba(44,26,14,0.88)] font-['Press_Start_2P',_'Courier_New',monospace]">
      <h1
        className="text-4xl md:text-5xl mb-8 tracking-wider animate-bounce"
        style={{
          color: isWin ? '#f4a460' : '#e04040',
          textShadow: isWin
            ? '0 0 20px rgba(244,164,96,0.5)'
            : '0 0 20px rgba(224,64,64,0.5)',
        }}
      >
        {isWin ? '胜利!' : '你阵亡了'}
      </h1>

      <div className="border-2 border-[#6b4a2a] p-8 mb-10 text-center bg-[#1a0e04]/40">
        <div className="text-[#b8956a] text-xs mb-3 tracking-widest">战绩</div>
        <div className="text-[#ff4444] text-3xl font-bold mb-2">{player.killCount}</div>
        <div className="text-[#8a6e4a] text-xs">击杀数</div>
      </div>

      <div className="flex gap-6">
        <button
          onClick={() => setScreen('PLAYING')}
          className="px-8 py-3 text-sm border-4 border-[#f4a460] text-[#f4a460] bg-transparent cursor-pointer hover:bg-[#f4a460] hover:text-[#2c1a0e] transition-all"
          style={{ fontFamily: "'Press Start 2P', 'Courier New', monospace" }}
        >
          再来一局
        </button>
        <button
          onClick={resetGame}
          className="px-8 py-3 text-sm border-4 border-[#8a6e4a] text-[#8a6e4a] bg-transparent cursor-pointer hover:bg-[#8a6e4a] hover:text-[#1a0e04] transition-all"
          style={{ fontFamily: "'Press Start 2P', 'Courier New', monospace" }}
        >
          返回菜单
        </button>
      </div>
    </div>
  )
}
