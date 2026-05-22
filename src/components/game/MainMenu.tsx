import { useGameStore } from '../../store/gameStore'

export default function MainMenu() {
  const { screen, setScreen } = useGameStore()

  if (screen !== 'MENU') return null

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#2c1a0e] font-['Press_Start_2P',_'Courier_New',monospace]">
      <div className="mb-16 text-center">
        <h1
          className="text-5xl md:text-6xl mb-4 tracking-wider animate-pulse"
          style={{
            color: '#f4a460',
            textShadow: '0 0 20px rgba(244,164,96,0.5), 0 0 40px rgba(244,164,96,0.3), 4px 4px 0 #5a3010',
          }}
        >
          PIXEL ARENA
        </h1>
        <p className="text-[#b8956a] text-sm tracking-widest">像素战场 · 第一人称射击</p>
      </div>

      <button
        onClick={() => setScreen('PLAYING')}
        className="px-12 py-4 text-xl mb-16 border-4 border-[#f4a460] text-[#f4a460] bg-transparent cursor-pointer transition-all hover:bg-[#f4a460] hover:text-[#2c1a0e] focus:outline-none"
        style={{
          boxShadow: '4px 4px 0 #5a3010',
          fontFamily: "'Press Start 2P', 'Courier New', monospace",
        }}
      >
        START GAME
      </button>

      <div className="border-2 border-[#6b4a2a] p-6 max-w-md bg-[#1a0e04]/40">
        <h2 className="text-[#f4a460] text-xs mb-4 text-center tracking-widest">操作说明</h2>
        <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-xs text-[#c4a46c]">
          <div className="text-right">
            <span className="border border-[#6b4a2a] px-2 py-0.5 text-[#f4a460]">W A S D</span>
          </div>
          <div>移动</div>

          <div className="text-right">
            <span className="border border-[#6b4a2a] px-2 py-0.5 text-[#f4a460]">鼠标</span>
          </div>
          <div>视角</div>

          <div className="text-right">
            <span className="border border-[#6b4a2a] px-2 py-0.5 text-[#f4a460]">左键</span>
          </div>
          <div>攻击/射击</div>

          <div className="text-right">
            <span className="border border-[#6b4a2a] px-2 py-0.5 text-[#f4a460]">右键</span>
          </div>
          <div>匕首重击</div>

          <div className="text-right">
            <span className="border border-[#6b4a2a] px-2 py-0.5 text-[#f4a460]">F</span>
          </div>
          <div>换弹</div>

          <div className="text-right">
            <span className="border border-[#6b4a2a] px-2 py-0.5 text-[#f4a460]">1 2 3 4</span>
          </div>
          <div>切换武器</div>

          <div className="text-right">
            <span className="border border-[#6b4a2a] px-2 py-0.5 text-[#f4a460]">SPACE</span>
          </div>
          <div>跳跃</div>
        </div>
      </div>

      <p className="mt-12 text-[#6b4a2a] text-[8px]">进入迷宫，消灭所有敌人</p>
    </div>
  )
}
