import { create } from 'zustand'
import {
  PLAYER_MAX_HEALTH,
  WeaponType,
  WEAPON_CONFIGS,
  EnemyType,
  AIState,
  type GameScreen,
  type GameResult,
} from '../game/constants'

export interface Vec3 { x: number; y: number; z: number }
export interface Vec2 { x: number; y: number }

export interface PlayerData {
  health: number
  maxHealth: number
  currentWeapon: WeaponType
  pistolAmmo: number
  pistolSpare: number
  pistolMaxCylinder: number
  pistolMaxSpare: number
  smgAmmo: number
  smgMaxAmmo: number
  shotgunAmmo: number
  shotgunMaxAmmo: number
  shotgunSpare: number
  shotgunMaxSpare: number
  isReloading: boolean
  reloadTimer: number
  killCount: number
  isAlive: boolean
}

export interface EnemyData {
  id: number
  type: EnemyType
  health: number
  maxHealth: number
  position: Vec3
  state: AIState
  isAlive: boolean
  speed: number
}

export interface MazeCell {
  isWall: boolean
}

export interface MazeData {
  width: number
  height: number
  cellSize: number
  grid: number[][]
  playerSpawn: Vec3
  enemySpawns: Vec3[]
  outdoor: boolean
}

export interface ShootResult {
  success: boolean
  damage: number
  weaponType: WeaponType
}

export interface GameState {
  screen: GameScreen
  result: GameResult | null
  player: PlayerData
  enemies: EnemyData[]
  maze: MazeData | null
  isPointerLocked: boolean

  setScreen: (screen: GameScreen) => void
  setResult: (result: GameResult) => void
  setPointerLocked: (locked: boolean) => void

  damagePlayer: (amount: number) => void
  damageEnemy: (enemyId: number, amount: number) => void
  killEnemy: (enemyId: number) => void

  switchWeapon: (weapon: WeaponType) => void
  shoot: () => ShootResult
  startReload: () => void
  updateReload: (dt: number) => void

  initGame: (maze: MazeData) => void
  resetGame: () => void
}

const shotCfg = WEAPON_CONFIGS[WeaponType.SHOTGUN]
const pistolCfg = WEAPON_CONFIGS[WeaponType.PISTOL]
const smgCfg = WEAPON_CONFIGS[WeaponType.SMG]

const DEFAULT_PLAYER: PlayerData = {
  health: PLAYER_MAX_HEALTH,
  maxHealth: PLAYER_MAX_HEALTH,
  currentWeapon: WeaponType.SMG,
  pistolAmmo: pistolCfg.cylinderSize!,
  pistolSpare: pistolCfg.spareAmmo!,
  pistolMaxCylinder: pistolCfg.cylinderSize!,
  pistolMaxSpare: pistolCfg.spareAmmo!,
  smgAmmo: smgCfg.maxAmmo!,
  smgMaxAmmo: smgCfg.maxAmmo!,
  shotgunAmmo: shotCfg.maxAmmo!,
  shotgunMaxAmmo: shotCfg.maxAmmo!,
  shotgunSpare: shotCfg.spareAmmo!,
  shotgunMaxSpare: shotCfg.spareAmmo!,
  isReloading: false,
  reloadTimer: 0,
  killCount: 0,
  isAlive: true,
}

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'MENU',
  result: null,
  player: { ...DEFAULT_PLAYER },
  enemies: [],
  maze: null,
  isPointerLocked: false,

  setScreen: (screen) => set({ screen }),
  setResult: (result) => set({ result }),
  setPointerLocked: (locked) => set({ isPointerLocked: locked }),

  damagePlayer: (amount) => {
    const state = get()
    const newHealth = Math.max(0, state.player.health - amount)
    set({ player: { ...state.player, health: newHealth, isAlive: newHealth > 0 } })
    if (newHealth <= 0) set({ screen: 'GAME_OVER', result: 'LOSE' })
  },

  damageEnemy: (enemyId, amount) => {
    const state = get()
    set({
      enemies: state.enemies.map((e) => {
        if (e.id !== enemyId || !e.isAlive) return e
        const newHealth = Math.max(0, e.health - amount)
        return { ...e, health: newHealth, isAlive: newHealth > 0, state: newHealth <= 0 ? AIState.DEAD : e.state }
      }),
    })
  },

  killEnemy: (enemyId) => {
    const state = get()
    const newKillCount = state.player.killCount + 1
    const allDead = state.enemies.every((e) => (e.id === enemyId ? true : !e.isAlive))
    set({ player: { ...state.player, killCount: newKillCount } })
    if (allDead) set({ screen: 'GAME_OVER', result: 'WIN' })
  },

  switchWeapon: (weapon) => {
    const state = get()
    if (state.player.currentWeapon === weapon) return
    set({ player: { ...state.player, currentWeapon: weapon, isReloading: false, reloadTimer: 0 } })
  },

  shoot: () => {
    const state = get()
    const weapon = state.player.currentWeapon
    const cfg = WEAPON_CONFIGS[weapon]

    if (state.player.isReloading) return { success: false, damage: 0, weaponType: weapon }

    if (weapon === WeaponType.DAGGER) return { success: true, damage: cfg.damage, weaponType: weapon }

    if (weapon === WeaponType.PISTOL) {
      if (state.player.pistolAmmo <= 0) { get().startReload(); return { success: false, damage: 0, weaponType: weapon } }
      set({ player: { ...state.player, pistolAmmo: state.player.pistolAmmo - 1 } })
      return { success: true, damage: cfg.damage, weaponType: weapon }
    }

    if (weapon === WeaponType.SMG) {
      if (state.player.smgAmmo <= 0) { get().startReload(); return { success: false, damage: 0, weaponType: weapon } }
      set({ player: { ...state.player, smgAmmo: state.player.smgAmmo - 1 } })
      return { success: true, damage: cfg.damage, weaponType: weapon }
    }

    if (weapon === WeaponType.SHOTGUN) {
      if (state.player.shotgunAmmo <= 0) { get().startReload(); return { success: false, damage: 0, weaponType: weapon } }
      set({ player: { ...state.player, shotgunAmmo: state.player.shotgunAmmo - 1 } })
      return { success: true, damage: cfg.damage, weaponType: weapon }
    }

    return { success: false, damage: 0, weaponType: weapon }
  },

  startReload: () => {
    const state = get()
    if (state.player.isReloading) return
    const weapon = state.player.currentWeapon

    if (weapon === WeaponType.DAGGER) return

    if (weapon === WeaponType.PISTOL) {
      if (state.player.pistolAmmo === state.player.pistolMaxCylinder) return
      if (state.player.pistolSpare <= 0) return
    }
    if (weapon === WeaponType.SMG) {
      if (state.player.smgAmmo === state.player.smgMaxAmmo) return
    }
    if (weapon === WeaponType.SHOTGUN) {
      if (state.player.shotgunAmmo === state.player.shotgunMaxAmmo) return
      if (state.player.shotgunSpare <= 0) return
    }

    set({ player: { ...state.player, isReloading: true, reloadTimer: 0 } })
  },

  updateReload: (dt) => {
    const state = get()
    if (!state.player.isReloading) return

    const weapon = state.player.currentWeapon
    const cfg = WEAPON_CONFIGS[weapon]
    const reloadTime = cfg.reloadTime ?? 2

    const newTimer = state.player.reloadTimer + dt
    if (newTimer >= reloadTime) {
      if (weapon === WeaponType.PISTOL) {
        const needed = state.player.pistolMaxCylinder - state.player.pistolAmmo
        const toLoad = Math.min(needed, state.player.pistolSpare)
        set({ player: { ...state.player, isReloading: false, reloadTimer: 0, pistolAmmo: state.player.pistolAmmo + toLoad, pistolSpare: state.player.pistolSpare - toLoad } })
      } else if (weapon === WeaponType.SMG) {
        set({ player: { ...state.player, isReloading: false, reloadTimer: 0, smgAmmo: state.player.smgMaxAmmo } })
      } else if (weapon === WeaponType.SHOTGUN) {
        const needed = state.player.shotgunMaxAmmo - state.player.shotgunAmmo
        const toLoad = Math.min(needed, state.player.shotgunSpare)
        set({ player: { ...state.player, isReloading: false, reloadTimer: 0, shotgunAmmo: state.player.shotgunAmmo + toLoad, shotgunSpare: state.player.shotgunSpare - toLoad } })
      }
    } else {
      set({ player: { ...state.player, reloadTimer: newTimer } })
    }
  },

  initGame: (maze) => {
    set({
      screen: 'PLAYING',
      result: null,
      player: { ...DEFAULT_PLAYER, currentWeapon: WeaponType.SMG },
      enemies: maze.enemySpawns.map((pos, i) => ({
        id: i,
        type: [EnemyType.PATROL, EnemyType.GUARD, EnemyType.ASSAULT, EnemyType.ELITE][i] as EnemyType,
        health: 100,
        maxHealth: 100,
        position: { ...pos },
        state: AIState.IDLE,
        isAlive: true,
        speed: [2, 1.5, 3, 4][i],
      })),
      maze,
    })
  },

  resetGame: () => {
    set({ screen: 'MENU', result: null, player: { ...DEFAULT_PLAYER }, enemies: [], maze: null })
  },
}))
