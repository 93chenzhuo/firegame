import * as THREE from 'three'
import { type Vec3 } from '../store/gameStore'
import {
  ENEMY_VISION_RANGE,
  ENEMY_VISION_ANGLE,
  ENEMY_LOSE_SIGHT_TIME,
  ENEMY_SEARCH_TIME,
  ENEMY_HEARING_RANGE,
  EnemyType,
  AIState,
  WeaponType,
} from './constants'
import { type AudioManager } from './AudioManager'

export interface EnemyWeaponConfig {
  damage: number
  range: number
  fireRate: number
  pellets: number
  pelletDamage: number
}

export const ENEMY_WEAPON_CONFIGS: Record<WeaponType, EnemyWeaponConfig> = {
  [WeaponType.DAGGER]: { damage: 0, range: 0, fireRate: 0, pellets: 0, pelletDamage: 0 },
  [WeaponType.PISTOL]: { damage: 15, range: 18, fireRate: 0.7, pellets: 1, pelletDamage: 15 },
  [WeaponType.SMG]: { damage: 8, range: 14, fireRate: 0.25, pellets: 1, pelletDamage: 8 },
  [WeaponType.SHOTGUN]: { damage: 0, range: 10, fireRate: 1.2, pellets: 5, pelletDamage: 12 },
}

const ENEMY_WEAPON_POOL: WeaponType[] = [
  WeaponType.PISTOL,
  WeaponType.SMG,
  WeaponType.SHOTGUN,
]

const WEAPON_COLORS: Record<WeaponType, number> = {
  [WeaponType.DAGGER]: 0xaaaaaa,
  [WeaponType.PISTOL]: 0xdddd44,
  [WeaponType.SMG]: 0x44cc44,
  [WeaponType.SHOTGUN]: 0xcc8844,
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export class Enemy {
  mesh: THREE.Group
  weaponMesh: THREE.Group
  healthBar: THREE.Mesh
  healthBarBg: THREE.Mesh
  id: number
  type: EnemyType
  weaponType: WeaponType
  health: number
  maxHealth: number
  position: Vec3
  velocity: Vec3
  state: AIState
  aiTimer: number
  patrolIndex: number
  patrolPath: Vec3[]
  speed: number
  attackCooldown: number
  searchTarget: Vec3 | null
  lastSeenPlayerPos: Vec3 | null
  isAlive: boolean

  weaponDamage: number
  weaponRange: number
  weaponFireRate: number
  weaponPellets: number
  weaponPelletDamage: number
  fireTimer: number

  constructor(
    id: number,
    type: EnemyType,
    position: Vec3,
    texture: THREE.CanvasTexture,
    grid: number[][],
    cellSize: number
  ) {
    this.id = id
    this.type = type
    this.weaponType = pickRandom(ENEMY_WEAPON_POOL)

    const wcfg = ENEMY_WEAPON_CONFIGS[this.weaponType]
    this.weaponDamage = wcfg.damage
    this.weaponRange = wcfg.range
    this.weaponFireRate = wcfg.fireRate
    this.weaponPellets = wcfg.pellets
    this.weaponPelletDamage = wcfg.pelletDamage
    this.fireTimer = this.weaponFireRate

    this.health = 100
    this.maxHealth = 100
    this.position = { ...position }
    this.velocity = { x: 0, y: 0, z: 0 }
    this.state = AIState.IDLE
    this.aiTimer = 0
    this.patrolIndex = 0
    this.patrolPath = this.generatePatrolPath(position, grid, cellSize)
    this.speed = this.getSpeed(type)
    this.attackCooldown = 0
    this.searchTarget = null
    this.lastSeenPlayerPos = null
    this.isAlive = true

    this.mesh = this.createMesh(texture)
    this.mesh.position.set(position.x, position.y, position.z)

    this.weaponMesh = this.createWeaponMesh()
    this.mesh.add(this.weaponMesh)

    this.healthBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.15),
      new THREE.MeshBasicMaterial({ color: 0x333333, side: THREE.DoubleSide })
    )
    this.healthBarBg.position.y = 2.2
    this.healthBarBg.renderOrder = 1

    this.healthBar = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.15),
      new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide })
    )
    this.healthBar.position.y = 2.2
    this.healthBar.position.z = 0.01
    this.healthBar.renderOrder = 2

    this.mesh.add(this.healthBarBg)
    this.mesh.add(this.healthBar)
  }

  private getSpeed(type: EnemyType): number {
    switch (type) {
      case EnemyType.PATROL: return 2
      case EnemyType.GUARD: return 1.5
      case EnemyType.ASSAULT: return 3
      case EnemyType.ELITE: return 4
    }
  }

  private createWeaponMesh(): THREE.Group {
    const group = new THREE.Group()
    const color = WEAPON_COLORS[this.weaponType]
    const weaponMat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.5, emissive: color, emissiveIntensity: 0.15 })

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.35), weaponMat)
    body.position.set(0.3, 0.85, 0.3)
    group.add(body)

    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.3), weaponMat)
    barrel.position.set(0.3, 0.85, 0.6)
    group.add(barrel)

    return group
  }

  private createMesh(texture: THREE.CanvasTexture): THREE.Group {
    const group = new THREE.Group()
    const bodyMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 1 })
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.8), bodyMat)
    body.position.y = 0.8
    group.add(body)

    const headMat = new THREE.MeshStandardMaterial({ color: 0xffcc99, roughness: 0.8 })
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), headMat)
    head.position.y = 1.85
    group.add(head)

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 })
    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), eyeMat)
    leftEye.position.set(-0.1, 1.9, 0.26)
    group.add(leftEye)
    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), eyeMat)
    rightEye.position.set(0.1, 1.9, 0.26)
    group.add(rightEye)

    return group
  }

  private generatePatrolPath(
    start: Vec3,
    grid: number[][],
    cellSize: number
  ): Vec3[] {
    const cx = Math.floor(start.x / cellSize)
    const cz = Math.floor(start.z / cellSize)
    const gridW = grid[0].length
    const gridH = grid.length

    const openCells: { gx: number; gz: number }[] = []
    const searchRadius = 6
    for (let gz = Math.max(0, cz - searchRadius); gz < Math.min(gridH, cz + searchRadius + 1); gz++) {
      for (let gx = Math.max(0, cx - searchRadius); gx < Math.min(gridW, cx + searchRadius + 1); gx++) {
        if (grid[gz][gx] === 0) {
          const dgx = gx - cx
          const dgz = gz - cz
          if (dgx * dgx + dgz * dgz >= 1) {
            openCells.push({ gx, gz })
          }
        }
      }
    }

    if (openCells.length === 0) {
      return [{ ...start }]
    }

    const shuffled = [...openCells]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }

    const waypointCount = Math.min(5, shuffled.length)
    const path: Vec3[] = []
    for (let i = 0; i < waypointCount; i++) {
      path.push({
        x: (shuffled[i].gx + 0.5) * cellSize,
        y: start.y,
        z: (shuffled[i].gz + 0.5) * cellSize,
      })
    }

    return path
  }

  update(dt: number, playerPos: Vec3, mazeGrid: number[][], cellSize: number, audio: AudioManager): void {
    if (!this.isAlive) return

    this.attackCooldown -= dt
    this.fireTimer = Math.max(0, this.fireTimer - dt)

    const dx = playerPos.x - this.position.x
    const dz = playerPos.z - this.position.z
    const distToPlayer = Math.sqrt(dx * dx + dz * dz)

    const canSeePlayer = distToPlayer < ENEMY_VISION_RANGE && this.hasLineOfSight(playerPos, mazeGrid, cellSize)

    this.updateState(dt, distToPlayer, canSeePlayer, playerPos, audio)
    this.executeBehavior(dt, playerPos, mazeGrid, cellSize, audio)
    this.updateHealthBar()
    this.updateAnimation(dt)
    this.updateWeaponRot(dt)
  }

  canAttack(): boolean {
    return this.fireTimer <= 0
  }

  consumeAttack(): void {
    this.fireTimer = this.weaponFireRate
    this.attackCooldown = this.weaponFireRate
  }

  private updateState(
    dt: number,
    distToPlayer: number,
    canSeePlayer: boolean,
    playerPos: Vec3,
    audio: AudioManager
  ): void {
    this.aiTimer += dt

    switch (this.state) {
      case AIState.IDLE:
        if (this.aiTimer > 0.5) {
          this.state = AIState.PATROL
          this.aiTimer = 0
        }
        break

      case AIState.PATROL:
        if (canSeePlayer) {
          this.state = AIState.CHASE
          this.lastSeenPlayerPos = { ...playerPos }
          this.aiTimer = 0
        }
        break

      case AIState.ALERT:
        this.searchTarget = { ...playerPos }
        this.state = AIState.SEARCH
        this.aiTimer = 0
        break

      case AIState.SEARCH:
        if (canSeePlayer) {
          this.state = AIState.CHASE
          this.lastSeenPlayerPos = { ...playerPos }
          this.aiTimer = 0
        } else if (this.aiTimer > ENEMY_SEARCH_TIME) {
          this.state = AIState.PATROL
          this.searchTarget = null
          this.aiTimer = 0
        }
        break

      case AIState.CHASE:
        if (canSeePlayer) {
          this.lastSeenPlayerPos = { ...playerPos }
          this.aiTimer = 0
        } else {
          if (this.aiTimer > ENEMY_LOSE_SIGHT_TIME) {
            this.searchTarget = this.lastSeenPlayerPos
              ? { ...this.lastSeenPlayerPos }
              : null
            this.state = this.searchTarget ? AIState.SEARCH : AIState.PATROL
            this.lastSeenPlayerPos = null
            this.aiTimer = 0
          }
        }
        if (distToPlayer < this.weaponRange && canSeePlayer) {
          this.state = AIState.ATTACK
          this.aiTimer = 0
        }
        break

      case AIState.ATTACK:
        if (!canSeePlayer || distToPlayer > this.weaponRange * 1.2) {
          this.state = AIState.CHASE
          this.aiTimer = 0
        }
        break
    }
  }

  private executeBehavior(
    dt: number,
    playerPos: Vec3,
    mazeGrid: number[][],
    cellSize: number,
    audio: AudioManager
  ): void {
    switch (this.state) {
      case AIState.IDLE: break
      case AIState.PATROL: this.executePatrol(dt, mazeGrid, cellSize); break
      case AIState.SEARCH: this.executeSearch(dt, mazeGrid, cellSize); break
      case AIState.CHASE: this.executeChase(dt, playerPos, mazeGrid, cellSize); break
      case AIState.ATTACK: this.executeAttack(dt, playerPos); break
    }
  }

  private executePatrol(dt: number, grid: number[][], cellSize: number): void {
    if (this.patrolPath.length === 0) return

    const target = this.patrolPath[this.patrolIndex]
    const dx = target.x - this.position.x
    const dz = target.z - this.position.z
    const dist = Math.sqrt(dx * dx + dz * dz)

    if (dist < 0.5) {
      this.patrolIndex = (this.patrolIndex + 1) % this.patrolPath.length
      this.aiTimer = 0
      return
    }

    const speed = this.speed * 0.7
    this.moveTowards(dx / dist, dz / dist, speed * dt, grid, cellSize)
  }

  private executeSearch(dt: number, grid: number[][], cellSize: number): void {
    if (!this.searchTarget) return
    const dx = this.searchTarget.x - this.position.x
    const dz = this.searchTarget.z - this.position.z
    const dist = Math.sqrt(dx * dx + dz * dz)

    if (dist < 0.5) {
      this.searchTarget = null
      this.state = AIState.PATROL
      return
    }

    this.moveTowards(dx / dist, dz / dist, this.speed * 0.7 * dt, grid, cellSize)
  }

  private executeChase(dt: number, playerPos: Vec3, grid: number[][], cellSize: number): void {
    const target = this.lastSeenPlayerPos || playerPos
    const dx = target.x - this.position.x
    const dz = target.z - this.position.z
    const dist = Math.sqrt(dx * dx + dz * dz)

    if (dist < 0.1) return

    this.moveTowards(dx / dist, dz / dist, this.speed * dt, grid, cellSize)
  }

  private executeAttack(_dt: number, playerPos: Vec3): void {
    const dx = playerPos.x - this.position.x
    const dz = playerPos.z - this.position.z
    const angle = Math.atan2(dx, dz)
    this.mesh.rotation.y = angle
  }

  private moveTowards(
    dirX: number,
    dirZ: number,
    amount: number,
    grid: number[][],
    cellSize: number
  ): void {
    const newX = this.position.x + dirX * amount
    const newZ = this.position.z + dirZ * amount

    const radius = 0.35
    if (!this.collides(newX, this.position.z, radius, grid, cellSize)) {
      this.position.x = newX
    }
    if (!this.collides(this.position.x, newZ, radius, grid, cellSize)) {
      this.position.z = newZ
    }

    this.mesh.position.x = this.position.x
    this.mesh.position.z = this.position.z

    const angle = Math.atan2(dirX, dirZ)
    this.mesh.rotation.y = angle
  }

  private collides(
    x: number,
    z: number,
    radius: number,
    grid: number[][],
    cellSize: number
  ): boolean {
    const cx = Math.floor(x / cellSize)
    const cz = Math.floor(z / cellSize)

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx
        const nz = cz + dy
        if (nx >= 0 && nx < grid[0].length && nz >= 0 && nz < grid.length && grid[nz][nx] === 1) {
          const wallMinX = nx * cellSize
          const wallMaxX = (nx + 1) * cellSize
          const wallMinZ = nz * cellSize
          const wallMaxZ = (nz + 1) * cellSize

          const closestX = Math.max(wallMinX, Math.min(x, wallMaxX))
          const closestZ = Math.max(wallMinZ, Math.min(z, wallMaxZ))
          const distX = x - closestX
          const distZ = z - closestZ
          if (distX * distX + distZ * distZ < radius * radius) {
            return true
          }
        }
      }
    }
    return false
  }

  hasLineOfSight(
    playerPos: Vec3,
    grid: number[][],
    cellSize: number
  ): boolean {
    const dx = playerPos.x - this.position.x
    const dz = playerPos.z - this.position.z
    const dist = Math.sqrt(dx * dx + dz * dz)

    const angleToPlayer = Math.atan2(dx, dz)
    let angleDiff = angleToPlayer - this.mesh.rotation.y
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2
    if (Math.abs(angleDiff) > ENEMY_VISION_ANGLE) return false

    const steps = Math.ceil(dist / 0.5)
    for (let i = 1; i < steps; i++) {
      const t = i / steps
      const checkX = this.position.x + dx * t
      const checkZ = this.position.z + dz * t
      const cx = Math.floor(checkX / cellSize)
      const cz = Math.floor(checkZ / cellSize)
      if (cx >= 0 && cx < grid[0].length && cz >= 0 && cz < grid.length && grid[cz][cx] === 1) {
        return false
      }
    }
    return true
  }

  hearGunshot(playerPos: Vec3): void {
    const dx = playerPos.x - this.position.x
    const dz = playerPos.z - this.position.z
    const dist = Math.sqrt(dx * dx + dz * dz)
    if (dist < ENEMY_HEARING_RANGE) {
      if (this.state === AIState.PATROL || this.state === AIState.IDLE) {
        this.state = AIState.ALERT
        this.aiTimer = 0
      }
    }
  }

  takeDamage(amount: number): boolean {
    this.health -= amount
    if (this.health <= 0) {
      this.health = 0
      this.isAlive = false
      this.state = AIState.DEAD
      this.mesh.position.y = 0.1
      this.mesh.rotation.x = -Math.PI / 2
      return true
    }
    this.state = AIState.CHASE
    this.aiTimer = 0
    return false
  }

  private updateHealthBar(): void {
    const ratio = this.health / this.maxHealth
    this.healthBar.scale.x = ratio
    this.healthBar.position.x = -(1.5 / 2) * (1 - ratio)
    this.healthBarBg.visible = ratio < 1

    if (ratio > 0.6) {
      (this.healthBar.material as THREE.MeshBasicMaterial).color.setHex(0x00ff00)
    } else if (ratio > 0.3) {
      (this.healthBar.material as THREE.MeshBasicMaterial).color.setHex(0xffff00)
    } else {
      (this.healthBar.material as THREE.MeshBasicMaterial).color.setHex(0xff0000)
    }
  }

  private updateAnimation(_dt: number): void {
    if (this.state === AIState.PATROL || this.state === AIState.CHASE || this.state === AIState.ATTACK) {
      const bob = Math.sin(Date.now() * 0.01) * 0.05
      this.mesh.position.y = this.position.y + bob
    }
  }

  private updateWeaponRot(_dt: number): void {
    const bob = Math.sin(Date.now() * 0.008) * 0.03
    this.weaponMesh.rotation.x = bob
  }
}

export function createEnemies(
  spawns: Vec3[],
  textures: Record<string, THREE.CanvasTexture>,
  grid: number[][],
  cellSize: number
): Enemy[] {
  const types = [EnemyType.PATROL, EnemyType.GUARD, EnemyType.ASSAULT, EnemyType.ELITE]
  return spawns.map((pos, i) => {
    const type = types[i]
    const texture = textures[type] || Object.values(textures)[0]
    return new Enemy(i, type, pos, texture, grid, cellSize)
  })
}
