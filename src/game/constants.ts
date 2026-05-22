export const MAZE_WIDTH = 80
export const MAZE_HEIGHT = 48
export const CELL_SIZE = 3
export const WALL_HEIGHT = 3

export const PLAYER_MAX_HEALTH = 100
export const PLAYER_MOVE_SPEED = 8
export const PLAYER_JUMP_FORCE = 6
export const PLAYER_GRAVITY = 16
export const PLAYER_HEIGHT = 1.6
export const PLAYER_RADIUS = 0.3

export enum WeaponType {
  DAGGER = 'DAGGER',
  PISTOL = 'PISTOL',
  SMG = 'SMG',
  SHOTGUN = 'SHOTGUN',
}

export const WEAPON_CONFIGS: Record<WeaponType, {
  damage: number
  heavyDamage?: number
  range: number
  attackRate?: number
  heavyRate?: number
  cylinderSize?: number
  spareAmmo?: number
  fireRate?: number
  reloadTime?: number
  maxAmmo?: number
  pellets?: number
  pelletDamage?: number
  minDamageRatio?: number
}> = {
  [WeaponType.DAGGER]: {
    damage: 20,
    heavyDamage: 50,
    range: 2.5,
    attackRate: 0.4,
    heavyRate: 0.8,
  },
  [WeaponType.PISTOL]: {
    damage: 40,
    cylinderSize: 6,
    spareAmmo: 24,
    fireRate: 0.4,
    reloadTime: 2.5,
    range: 80,
  },
  [WeaponType.SMG]: {
    damage: 30,
    maxAmmo: 30,
    fireRate: 0.1,
    reloadTime: 2,
    range: 100,
  },
  [WeaponType.SHOTGUN]: {
    damage: 25,
    maxAmmo: 8,
    spareAmmo: 32,
    fireRate: 0.8,
    reloadTime: 3.0,
    range: 20,
    pellets: 8,
    pelletDamage: 12,
    minDamageRatio: 0.3,
  },
}

export const WEAPON_SLOTS: WeaponType[] = [
  WeaponType.DAGGER,
  WeaponType.PISTOL,
  WeaponType.SMG,
  WeaponType.SHOTGUN,
]

export const ENEMY_MAX_HEALTH = 100
export const ENEMY_DAMAGE = 30
export const ENEMY_ATTACK_COOLDOWN = 1
export const ENEMY_ATTACK_RANGE = 10
export const ENEMY_VISION_RANGE = 15
export const ENEMY_VISION_ANGLE = Math.PI * 0.6
export const ENEMY_LOSE_SIGHT_TIME = 5
export const ENEMY_SEARCH_TIME = 10
export const ENEMY_HEARING_RANGE = 20

export const ENEMY_SPEEDS = {
  PATROL: 2,
  GUARD: 1.5,
  ASSAULT: 3,
  ELITE: 4,
} as const

export enum EnemyType {
  PATROL = 'PATROL',
  GUARD = 'GUARD',
  ASSAULT = 'ASSAULT',
  ELITE = 'ELITE',
}

export enum AIState {
  IDLE = 'IDLE',
  PATROL = 'PATROL',
  ALERT = 'ALERT',
  SEARCH = 'SEARCH',
  CHASE = 'CHASE',
  ATTACK = 'ATTACK',
  DEAD = 'DEAD',
}

export type GameScreen = 'MENU' | 'PLAYING' | 'GAME_OVER'
export type GameResult = 'WIN' | 'LOSE'
