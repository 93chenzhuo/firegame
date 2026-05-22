import { useGameStore } from '../../store/gameStore'
import { WeaponType } from '../../game/constants'

export default function HUD() {
  const player = useGameStore((s) => s.player)
  const screen = useGameStore((s) => s.screen)

  if (screen !== 'PLAYING') return null

  const healthPct = (player.health / player.maxHealth) * 100
  const healthColor =
    healthPct > 60 ? '#00dd44' : healthPct > 30 ? '#f4a460' : '#ff4444'

  const weaponLabels: Record<WeaponType, string> = {
    [WeaponType.DAGGER]: '匕首',
    [WeaponType.PISTOL]: '左轮手枪',
    [WeaponType.SMG]: '冲锋枪',
    [WeaponType.SHOTGUN]: '霰弹枪',
  }

  const weaponKeys: Record<WeaponType, string> = {
    [WeaponType.DAGGER]: '1',
    [WeaponType.PISTOL]: '2',
    [WeaponType.SMG]: '3',
    [WeaponType.SHOTGUN]: '4',
  }

  const renderAmmo = () => {
    const w = player.currentWeapon
    if (w === WeaponType.DAGGER) {
      return (
        <div style={{ color: '#ffe4c4' }}>
          <span className="text-lg">近战武器</span>
          <div className="text-[#8a6e4a] text-[10px] mt-0.5">
            左键轻击 20伤害 | 右键重击 50伤害
          </div>
        </div>
      )
    }
    if (w === WeaponType.PISTOL) {
      return (
        <div
          className="text-2xl font-bold"
          style={{
            color: player.isReloading ? '#f4a460' : player.pistolAmmo <= 1 ? '#ff4444' : '#ffe4c4',
          }}
        >
          {player.isReloading ? '装弹中...' : (
            <>
              <span className="text-3xl">{player.pistolAmmo}</span>
              <span className="text-[#8a6e4a] text-base"> / {player.pistolSpare}</span>
            </>
          )}
        </div>
      )
    }
    if (w === WeaponType.SMG) {
      return (
        <div
          className="text-2xl font-bold"
          style={{
            color: player.isReloading ? '#f4a460' : player.smgAmmo <= 5 ? '#ff4444' : '#ffe4c4',
          }}
        >
          {player.isReloading ? '装弹中...' : (
            <>
              <span className="text-3xl">{player.smgAmmo}</span>
              <span className="text-[#8a6e4a] text-base"> / {player.smgMaxAmmo}</span>
            </>
          )}
        </div>
      )
    }
    if (w === WeaponType.SHOTGUN) {
      return (
        <div
          className="text-2xl font-bold"
          style={{
            color: player.isReloading ? '#f4a460' : player.shotgunAmmo <= 1 ? '#ff4444' : '#ffe4c4',
          }}
        >
          {player.isReloading ? '装弹中...' : (
            <>
              <span className="text-3xl">{player.shotgunAmmo}</span>
              <span className="text-[#8a6e4a] text-base"> / {player.shotgunSpare}</span>
            </>
          )}
        </div>
      )
    }
  }

  return (
    <div className="absolute top-0 left-0 p-6 select-none pointer-events-none font-['Press_Start_2P',_'Courier_New',monospace]">
      <div className="mb-4">
        <div className="text-[#b8956a] text-[10px] mb-1 tracking-wider">生命值</div>
        <div className="w-48 h-5 border-2 border-[#f4a460] bg-[#1a0e04]">
          <div
            className="h-full transition-all duration-200"
            style={{ width: `${healthPct}%`, backgroundColor: healthColor }}
          />
        </div>
        <div className="text-right text-xs mt-1" style={{ color: healthColor }}>
          {player.health} / {player.maxHealth}
        </div>
      </div>

      <div className="mb-4">
        <div className="text-[#b8956a] text-[10px] mb-1 tracking-wider">
          武器 [{weaponKeys[player.currentWeapon]}] {weaponLabels[player.currentWeapon]}
        </div>
        {renderAmmo()}
        {player.isReloading && player.currentWeapon !== WeaponType.DAGGER && (
          <div className="w-32 h-1.5 mt-2 border border-[#8a6e4a] bg-[#1a0e04]">
            <div
              className="h-full bg-[#f4a460] transition-all duration-100"
              style={{ width: `${Math.min(100, (player.reloadTimer / 3) * 100)}%` }}
            />
          </div>
        )}
      </div>

      <div className="mb-3">
        <div className="text-[#b8956a] text-[10px] mb-1 tracking-wider">武器切换</div>
        <div className="flex gap-2">
          {([WeaponType.DAGGER, WeaponType.PISTOL, WeaponType.SMG, WeaponType.SHOTGUN] as WeaponType[]).map((wt) => (
            <div
              key={wt}
              className="px-2 py-0.5 border text-[10px]"
              style={{
                borderColor: player.currentWeapon === wt ? '#ffe4c4' : '#8a6e4a',
                color: player.currentWeapon === wt ? '#ffe4c4' : '#8a6e4a',
                backgroundColor: player.currentWeapon === wt ? '#2a1e0a' : 'transparent',
              }}
            >
              [{weaponKeys[wt]}]
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-[#b8956a] text-[10px] mb-1 tracking-wider">击杀</div>
        <div className="text-[#ff4444] text-2xl font-bold">{player.killCount}</div>
      </div>
    </div>
  )
}
