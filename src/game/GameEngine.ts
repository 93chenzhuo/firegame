import * as THREE from 'three'
import { useGameStore } from '../store/gameStore'
import { generateMaze } from './MazeGenerator'
import { AudioManager } from './AudioManager'
import { Weapon } from './Weapon'
import { BulletTracer } from './BulletTracer'
import { type Enemy, createEnemies } from './Enemy'
import {
  createBrickTexture,
  createFloorTexture,
  createCeilingTexture,
  createEnemyTexture,
} from './TextureGen'
import {
  CELL_SIZE,
  WALL_HEIGHT,
  PLAYER_MOVE_SPEED,
  PLAYER_JUMP_FORCE,
  PLAYER_GRAVITY,
  PLAYER_HEIGHT,
  PLAYER_RADIUS,
  WeaponType,
  WEAPON_CONFIGS,
  WEAPON_SLOTS,
  AIState,
} from './constants'
import { type Vec3 } from '../store/gameStore'

export class GameEngine {
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private clock: THREE.Clock

  private worldTarget: THREE.WebGLRenderTarget

  private postScene: THREE.Scene
  private postCamera: THREE.OrthographicCamera
  private postQuad: THREE.Mesh

  private weaponScene: THREE.Scene
  private weaponCamera: THREE.PerspectiveCamera

  private animFrameId: number | null = null
  private running = false

  audio: AudioManager
  private weapons: Map<WeaponType, Weapon>
  private currentWeaponType: WeaponType = WeaponType.SMG
  private tracer: BulletTracer

  private enemies: Enemy[] = []
  private readonly PIXEL_SCALE = 3

  private yaw = 0
  private pitch = 0
  private playerPos: Vec3 = { x: 0, y: 0, z: 0 }
  private playerVelocityY = 0
  private isOnGround = true

  private keys: Record<string, boolean> = {}
  private mouseDown = false
  private rightMouseDown = false

  private damageFlashTimer = 0
  private shakeTimer = 0
  private shakeIntensity = 0

  private switchCooldown = 0

  onDamageFlash: ((active: boolean) => void) | null = null
  onHitMarker: (() => void) | null = null

  readonly mapEntities = {
    playerX: 0, playerZ: 0, playerYaw: 0,
    enemies: [] as { x: number; z: number; alive: boolean }[]
  }

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0xc8b090)
    this.scene.fog = new THREE.Fog(0xc8b090, 120, 260)

    this.camera = new THREE.PerspectiveCamera(70, 1, 0.1, 300)

    this.weaponScene = new THREE.Scene()
    this.weaponCamera = new THREE.PerspectiveCamera(70, 1, 0.05, 10)
    this.weaponCamera.position.set(0, 0, 0)
    this.weaponCamera.rotation.order = 'YXZ'
    this.weaponScene.add(this.weaponCamera)

    this.postScene = new THREE.Scene()
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.postQuad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false })
    )
    this.postScene.add(this.postQuad)

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false })
    this.renderer.setPixelRatio(1)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.autoClear = true

    this.worldTarget = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    })

    this.clock = new THREE.Clock()
    this.audio = new AudioManager()
    this.tracer = new BulletTracer(this.scene)

    this.weapons = new Map()
    for (const wt of WEAPON_SLOTS) {
      const weapon = new Weapon(wt)
      weapon.setBaseTransform(
        new THREE.Vector3(0.22, -0.16, -0.7),
        new THREE.Euler(-0.03, -0.04, -0.01, 'YXZ')
      )
      weapon.weaponGroup.visible = false
      this.weaponCamera.add(weapon.weaponGroup)
      this.weapons.set(wt, weapon)
    }

    const activeWeapon = this.weapons.get(WeaponType.SMG)!
    activeWeapon.weaponGroup.visible = true

    const wpAmbient = new THREE.AmbientLight(0xffffff, 1.5)
    this.weaponScene.add(wpAmbient)
    const wpDir = new THREE.DirectionalLight(0xffffff, 0.6)
    wpDir.position.set(1, 2, -1)
    this.weaponScene.add(wpDir)

    this.setupLighting()
    this.setupInput()
    this.syncCanvasSize()

    window.addEventListener('resize', this.handleResize)
  }

  private syncCanvasSize(): void {
    const w = window.innerWidth
    const h = window.innerHeight
    if (w === 0 || h === 0) return

    const canvas = this.renderer.domElement as HTMLCanvasElement
    canvas.style.position = 'absolute'
    canvas.style.top = '0px'
    canvas.style.left = '0px'
    canvas.style.width = '100%'
    canvas.style.height = '100%'

    const aspect = w / h
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
    this.weaponCamera.aspect = aspect
    this.weaponCamera.updateProjectionMatrix()

    const drawW = Math.floor(w / this.PIXEL_SCALE)
    const drawH = Math.floor(h / this.PIXEL_SCALE)

    this.worldTarget.dispose()
    this.worldTarget = new THREE.WebGLRenderTarget(drawW, drawH, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    })

    const pixelAspect = drawW / drawH
    this.postQuad.geometry.dispose()
    this.postQuad.geometry = new THREE.PlaneGeometry(2 * pixelAspect, 2)
    ;(this.postQuad.material as THREE.MeshBasicMaterial).map = this.worldTarget.texture
    ;(this.postQuad.material as THREE.MeshBasicMaterial).needsUpdate = true

    this.postCamera.left = -pixelAspect
    this.postCamera.right = pixelAspect
    this.postCamera.updateProjectionMatrix()

    this.renderer.setSize(w, h, false)
  }

  private handleResize = (): void => { this.syncCanvasSize() }

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0xffeedd, 1.0)
    this.scene.add(ambient)

    const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.3)
    sunLight.position.set(40, 90, 20)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.set(2048, 2048)
    sunLight.shadow.camera.near = 0.5
    sunLight.shadow.camera.far = 350
    sunLight.shadow.camera.left = -140
    sunLight.shadow.camera.right = 140
    sunLight.shadow.camera.top = 140
    sunLight.shadow.camera.bottom = -140
    this.scene.add(sunLight)

    const fillLight = new THREE.DirectionalLight(0xccbb88, 0.4)
    fillLight.position.set(-5, 10, -5)
    this.scene.add(fillLight)
  }

  private setupInput(): void {
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true
      const store = useGameStore.getState()
      if (store.screen !== 'PLAYING') return

      const key = e.key.toLowerCase()
      if (key === 'f') {
        store.startReload()
        this.getActiveWeapon().startReload()
        this.audio.playReload()
      }
      if (key === '1') this.performWeaponSwitch(WeaponType.DAGGER)
      if (key === '2') this.performWeaponSwitch(WeaponType.PISTOL)
      if (key === '3') this.performWeaponSwitch(WeaponType.SMG)
      if (key === '4') this.performWeaponSwitch(WeaponType.SHOTGUN)
    })

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false
    })

    window.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.mouseDown = true
      if (e.button === 2) this.rightMouseDown = true
    })

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false
      if (e.button === 2) this.rightMouseDown = false
    })

    window.addEventListener('contextmenu', (e) => { e.preventDefault() })

    window.addEventListener('mousemove', (e) => {
      const store = useGameStore.getState()
      if (store.screen !== 'PLAYING' || !store.isPointerLocked) return
      const sensitivity = 0.002
      this.yaw -= e.movementX * sensitivity
      this.pitch -= e.movementY * sensitivity
      this.pitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, this.pitch))
    })
  }

  private getActiveWeapon(): Weapon {
    return this.weapons.get(this.currentWeaponType)!
  }

  private getMuzzleWorldPos(): THREE.Vector3 {
    const shootDir = new THREE.Vector3()
    this.camera.getWorldDirection(shootDir)
    const worldUp = new THREE.Vector3(0, 1, 0)
    const cameraRight = new THREE.Vector3().crossVectors(shootDir, worldUp).normalize()
    const cameraUp = new THREE.Vector3().crossVectors(cameraRight, shootDir).normalize()
    const muzzleOffset = cameraRight.clone().multiplyScalar(0.22)
      .add(cameraUp.clone().multiplyScalar(-0.13))
      .add(shootDir.clone().multiplyScalar(2.15))
    return this.camera.position.clone().add(muzzleOffset)
  }

  private getShootDirection(): THREE.Vector3 {
    const dir = new THREE.Vector3()
    this.camera.getWorldDirection(dir)
    return dir
  }

  private performWeaponSwitch(newType: WeaponType): void {
    if (this.currentWeaponType === newType) return
    if (this.switchCooldown > 0) return

    const store = useGameStore.getState()
    store.switchWeapon(newType)

    const oldWeapon = this.weapons.get(this.currentWeaponType)!
    const newWeapon = this.weapons.get(newType)!

    oldWeapon.weaponGroup.visible = false
    newWeapon.weaponGroup.visible = true

    this.currentWeaponType = newType
    this.switchCooldown = 0.3
  }

  start(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId)
      this.animFrameId = null
    }

    this.syncCanvasSize()

    const maze = generateMaze()
    const store = useGameStore.getState()
    store.initGame(maze)

    this.playerPos = { ...maze.playerSpawn }
    this.playerPos.y = PLAYER_HEIGHT

    this.yaw = 0
    this.pitch = 0
    this.playerVelocityY = 0
    this.isOnGround = true

    this.scene.clear()
    this.tracer.clear()
    this.setupLighting()

    for (const weapon of this.weapons.values()) {
      weapon.weaponGroup.visible = false
    }
    const activeWeapon = this.weapons.get(WeaponType.SMG)!
    activeWeapon.weaponGroup.visible = true
    this.currentWeaponType = WeaponType.SMG

    this.buildMaze(maze)
    this.spawnEnemies(maze)

    this.clock.start()
    this.running = true
    this.loop()
  }

  private buildMaze(maze: ReturnType<typeof generateMaze>): void {
    const brickTex = createBrickTexture()
    const floorTex = createFloorTexture()
    const ceilingTex = createCeilingTexture()

    const wallMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 })
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 })
    const ceilingMat = new THREE.MeshStandardMaterial({ map: ceilingTex, roughness: 0.9 })

    const wallGeo = new THREE.BoxGeometry(CELL_SIZE, WALL_HEIGHT, CELL_SIZE)
    const floorGeo = new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE)
    const ceilingGeo = new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE)

    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const wx = (x + 0.5) * CELL_SIZE
        const wz = (y + 0.5) * CELL_SIZE

        const floor = new THREE.Mesh(floorGeo, floorMat)
        floor.rotation.x = -Math.PI / 2
        floor.position.set(wx, 0, wz)
        floor.receiveShadow = true
        this.scene.add(floor)

        if (maze.grid[y][x] === 1) {
          const wall = new THREE.Mesh(wallGeo, wallMat)
          wall.position.set(wx, WALL_HEIGHT / 2, wz)
          wall.castShadow = true
          wall.receiveShadow = true
          this.scene.add(wall)
        } else if (!maze.outdoor) {
          const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat)
          ceiling.rotation.x = Math.PI / 2
          ceiling.position.set(wx, WALL_HEIGHT, wz)
          this.scene.add(ceiling)
        }
      }
    }
  }

  private spawnEnemies(maze: ReturnType<typeof generateMaze>): void {
    this.enemies.forEach((e) => this.scene.remove(e.mesh))
    this.enemies = []

    const textures: Record<string, THREE.CanvasTexture> = {}
    const colors: Record<string, string> = {
      PATROL: '#cc0000',
      GUARD: '#0000cc',
      ASSAULT: '#cccc00',
      ELITE: '#cc00cc',
    }
    for (const [type, color] of Object.entries(colors)) {
      textures[type] = createEnemyTexture(color)
    }

    this.enemies = createEnemies(maze.enemySpawns, textures, maze.grid, CELL_SIZE)

    for (const enemy of this.enemies) {
      this.scene.add(enemy.mesh)
    }
  }

  private loop = (): void => {
    if (!this.running) return
    this.animFrameId = requestAnimationFrame(this.loop)

    const store = useGameStore.getState()
    const dt = Math.min(this.clock.getDelta(), 0.1)

    if (store.screen !== 'PLAYING') {
      this.render()
      if (store.screen === 'GAME_OVER') { this.running = false }
      return
    }

    this.switchCooldown = Math.max(0, this.switchCooldown - dt)

    this.updatePlayer(dt, store)
    this.updateWeapon(dt, store)
    this.updateEnemies(dt, store)

    this.mapEntities.playerX = this.playerPos.x
    this.mapEntities.playerZ = this.playerPos.z
    this.mapEntities.playerYaw = this.yaw
    this.mapEntities.enemies = this.enemies.map(e => ({
      x: e.position.x, z: e.position.z, alive: e.isAlive
    }))

    if (this.mouseDown) { this.tryShoot(store) }

    if (this.rightMouseDown && this.currentWeaponType === WeaponType.DAGGER) {
      this.tryHeavySlash(store)
    }

    store.updateReload(dt)

    this.updateEffects(dt)
    this.render()
  }

  private updatePlayer(dt: number, store: ReturnType<typeof useGameStore.getState>): void {
    if (!store.player.isAlive) return

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize()
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize()

    let moveX = 0
    let moveZ = 0

    if (this.keys['w']) { moveX += forward.x; moveZ += forward.z }
    if (this.keys['s']) { moveX -= forward.x; moveZ -= forward.z }
    if (this.keys['a']) { moveX -= right.x; moveZ -= right.z }
    if (this.keys['d']) { moveX += right.x; moveZ += right.z }

    const moveLen = Math.sqrt(moveX * moveX + moveZ * moveZ)
    if (moveLen > 0) {
      moveX = (moveX / moveLen) * PLAYER_MOVE_SPEED * dt
      moveZ = (moveZ / moveLen) * PLAYER_MOVE_SPEED * dt
    }

    if (this.keys[' '] && this.isOnGround) {
      this.playerVelocityY = PLAYER_JUMP_FORCE
      this.isOnGround = false
    }

    this.playerVelocityY -= PLAYER_GRAVITY * dt
    this.playerPos.y += this.playerVelocityY * dt

    const maze = store.maze!
    const grid = maze.grid

    const newX = this.playerPos.x + moveX
    const newZ = this.playerPos.z + moveZ

    if (!this.checkWallCollision(newX, this.playerPos.z, PLAYER_RADIUS, grid)) { this.playerPos.x = newX }
    if (!this.checkWallCollision(this.playerPos.x, newZ, PLAYER_RADIUS, grid)) { this.playerPos.z = newZ }

    if (this.playerPos.y <= PLAYER_HEIGHT) {
      this.playerPos.y = PLAYER_HEIGHT
      this.playerVelocityY = 0
      this.isOnGround = true
    }

    this.camera.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z)
    this.camera.rotation.order = 'YXZ'
    this.camera.rotation.y = this.yaw
    this.camera.rotation.x = this.pitch

    this.weaponCamera.rotation.y = this.yaw
    this.weaponCamera.rotation.x = this.pitch
  }

  private checkWallCollision(x: number, z: number, radius: number, grid: number[][]): boolean {
    const cx = Math.floor(x / CELL_SIZE)
    const cz = Math.floor(z / CELL_SIZE)

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx
        const nz = cz + dy
        if (nx >= 0 && nx < grid[0].length && nz >= 0 && nz < grid.length && grid[nz][nx] === 1) {
          const wallMinX = nx * CELL_SIZE
          const wallMaxX = (nx + 1) * CELL_SIZE
          const wallMinZ = nz * CELL_SIZE
          const wallMaxZ = (nz + 1) * CELL_SIZE

          const closestX = Math.max(wallMinX, Math.min(x, wallMaxX))
          const closestZ = Math.max(wallMinZ, Math.min(z, wallMaxZ))
          const dx2 = x - closestX
          const dz2 = z - closestZ

          if (dx2 * dx2 + dz2 * dz2 < radius * radius) return true
        }
      }
    }
    return false
  }

  private updateWeapon(dt: number, _store: ReturnType<typeof useGameStore.getState>): void {
    for (const weapon of this.weapons.values()) { weapon.update(dt) }
  }

  private tryShoot(store: ReturnType<typeof useGameStore.getState>): void {
    if (!store.player.isAlive) return
    const weapon = this.getActiveWeapon()
    if (!weapon.canFire()) return

    if (this.currentWeaponType === WeaponType.DAGGER) {
      this.tryMeleeAttack(store, weapon, false)
      return
    }

    if (this.currentWeaponType === WeaponType.SHOTGUN) {
      this.tryShootShotgun(store, weapon)
      return
    }

    const shot = store.shoot()
    if (!shot.success) return

    weapon.fire()
    this.audio.playShoot()

    const muzzlePos = this.getMuzzleWorldPos()
    const shootDir = this.getShootDirection()

    for (const enemy of this.enemies) { enemy.hearGunshot(this.playerPos) }

    const weaponRange = WEAPON_CONFIGS[this.currentWeaponType].range
    const raycaster = new THREE.Raycaster()
    raycaster.set(muzzlePos, shootDir)

    let closestEnemy: Enemy | null = null
    let closestDist = Infinity

    for (const enemy of this.enemies) {
      if (!enemy.isAlive) continue
      const intersections = raycaster.intersectObject(enemy.mesh, true)
      if (intersections.length > 0 && intersections[0].distance < weaponRange) {
        if (intersections[0].distance < closestDist) {
          closestDist = intersections[0].distance
          closestEnemy = enemy
        }
      }
    }

    let hitPoint: THREE.Vector3
    if (closestEnemy) {
      const isDead = closestEnemy.takeDamage(shot.damage)
      store.damageEnemy(closestEnemy.id, shot.damage)
      this.audio.playHit()
      this.audio.playEnemyHurt()
      this.onHitMarker?.()
      hitPoint = new THREE.Vector3().addVectors(muzzlePos, shootDir.clone().multiplyScalar(closestDist))
      if (isDead) { this.audio.playEnemyDeath(); store.killEnemy(closestEnemy.id) }
    } else {
      hitPoint = muzzlePos.clone().add(shootDir.clone().multiplyScalar(weaponRange))
    }
    this.tracer.addPlayerTracer(muzzlePos, hitPoint)
  }

  private tryShootShotgun(
    store: ReturnType<typeof useGameStore.getState>,
    weapon: Weapon
  ): void {
    const shot = store.shoot()
    if (!shot.success) return

    weapon.fire()
    this.audio.playShoot()

    const muzzlePos = this.getMuzzleWorldPos()
    const spreadBase = this.getShootDirection()

    for (const enemy of this.enemies) { enemy.hearGunshot(this.playerPos) }

    const cfg = WEAPON_CONFIGS[WeaponType.SHOTGUN]
    const pelletCount = cfg.pellets!
    const pelletBase = cfg.pelletDamage!
    const maxRange = cfg.range
    const minRatio = cfg.minDamageRatio!

    const hitMap = new Map<number, number>()

    const worldUp = new THREE.Vector3(0, 1, 0)
    const right = new THREE.Vector3().crossVectors(spreadBase, worldUp).normalize()
    const localUp = new THREE.Vector3().crossVectors(right, spreadBase).normalize()

    for (let i = 0; i < pelletCount; i++) {
      const angleOffset = (Math.random() - 0.5) * 0.08
      const verticalOffset = (Math.random() - 0.5) * 0.08

      const pelletDir = spreadBase.clone()
        .add(right.clone().multiplyScalar(angleOffset))
        .add(localUp.clone().multiplyScalar(verticalOffset))
        .normalize()

      const raycaster = new THREE.Raycaster()
      raycaster.set(muzzlePos, pelletDir)

      let closestEnemy: Enemy | null = null
      let closestDist = Infinity

      for (const enemy of this.enemies) {
        if (!enemy.isAlive) continue
        const intersections = raycaster.intersectObject(enemy.mesh, true)
        if (intersections.length > 0 && intersections[0].distance < maxRange) {
          if (intersections[0].distance < closestDist) {
            closestDist = intersections[0].distance
            closestEnemy = enemy
          }
        }
      }

      if (closestEnemy) {
        const distance = closestDist
        const falloff = Math.max(minRatio, 1 - distance / maxRange)
        const dmg = Math.round(pelletBase * falloff)

        hitMap.set(closestEnemy.id, (hitMap.get(closestEnemy.id) || 0) + dmg)

        const hitPoint = muzzlePos.clone().add(pelletDir.clone().multiplyScalar(distance))
        this.tracer.addPlayerTracer(muzzlePos, hitPoint)
      } else {
        const hitPoint = muzzlePos.clone().add(pelletDir.clone().multiplyScalar(maxRange * 0.5))
        this.tracer.addPlayerTracer(muzzlePos, hitPoint)
      }
    }

    let hitSomething = false
    for (const [enemyId, totalDamage] of hitMap) {
      if (totalDamage <= 0) continue
      hitSomething = true
      const enemy = this.enemies.find((e) => e.id === enemyId)
      if (!enemy) continue
      const isDead = enemy.takeDamage(totalDamage)
      store.damageEnemy(enemyId, totalDamage)
      this.audio.playEnemyHurt()
      if (isDead) { this.audio.playEnemyDeath(); store.killEnemy(enemyId) }
    }

    if (hitSomething) {
      this.audio.playHit()
      this.onHitMarker?.()
    }
  }

  private tryMeleeAttack(
    store: ReturnType<typeof useGameStore.getState>,
    weapon: Weapon,
    isHeavy: boolean
  ): void {
    const meleeRange = WEAPON_CONFIGS[WeaponType.DAGGER].range
    const damage = isHeavy ? WEAPON_CONFIGS[WeaponType.DAGGER].heavyDamage! : WEAPON_CONFIGS[WeaponType.DAGGER].damage

    const shootDir = new THREE.Vector3()
    this.camera.getWorldDirection(shootDir)
    const forward = new THREE.Vector3(shootDir.x, 0, shootDir.z).normalize()

    if (isHeavy) { weapon.heavySlash() } else { weapon.slash() }
    this.audio.playShoot()

    let hitEnemy: Enemy | null = null
    let closestDist = Infinity

    for (const enemy of this.enemies) {
      if (!enemy.isAlive) continue
      const dx = enemy.position.x - this.playerPos.x
      const dz = enemy.position.z - this.playerPos.z
      const dist = Math.sqrt(dx * dx + dz * dz)
      if (dist < meleeRange) {
        const toEnemy = new THREE.Vector3(dx, 0, dz).normalize()
        const dotProduct = forward.dot(toEnemy)
        if (dotProduct > 0.3 && dist < closestDist) { closestDist = dist; hitEnemy = enemy }
      }
    }

    if (hitEnemy) {
      const isDead = hitEnemy.takeDamage(damage)
      store.damageEnemy(hitEnemy.id, damage)
      this.audio.playHit(); this.audio.playEnemyHurt(); this.onHitMarker?.()
      if (isDead) { this.audio.playEnemyDeath(); store.killEnemy(hitEnemy.id) }
    }
  }

  private tryHeavySlash(store: ReturnType<typeof useGameStore.getState>): void {
    if (!store.player.isAlive) return
    const weapon = this.getActiveWeapon()
    if (!weapon.canFire()) return
    this.tryMeleeAttack(store, weapon, true)
  }

  private updateEnemies(dt: number, store: ReturnType<typeof useGameStore.getState>): void {
    if (!store.player.isAlive) return

    const maze = store.maze!

    for (const enemy of this.enemies) {
      enemy.update(dt, this.playerPos, maze.grid, CELL_SIZE, this.audio)

      if (enemy.isAlive && enemy.state === AIState.ATTACK && enemy.canAttack()) {
        const dx = this.playerPos.x - enemy.position.x
        const dz = this.playerPos.z - enemy.position.z
        const dist = Math.sqrt(dx * dx + dz * dz)
        if (dist < enemy.weaponRange && enemy.hasLineOfSight(this.playerPos, maze.grid, CELL_SIZE)) {
          enemy.consumeAttack()

          if (enemy.weaponType === WeaponType.SHOTGUN) {
            this.applyEnemyShotgunAttack(enemy, store)
          } else {
            this.applyEnemyHitscanAttack(enemy, dist, store)
          }
        }
      }
    }
  }

  private applyEnemyHitscanAttack(
    enemy: Enemy,
    dist: number,
    store: ReturnType<typeof useGameStore.getState>
  ): void {
    store.damagePlayer(enemy.weaponDamage)
    this.audio.playPlayerHurt()
    this.damageFlashTimer = 0.3; this.shakeTimer = 0.15; this.shakeIntensity = 0.3
    this.onDamageFlash?.(true)
    const enemyFrom = new THREE.Vector3(enemy.position.x, 1.5, enemy.position.z)
    const enemyTo = new THREE.Vector3(this.playerPos.x, PLAYER_HEIGHT, this.playerPos.z)
    this.tracer.addEnemyTracer(enemyFrom, enemyTo, enemy.weaponType)
  }

  private applyEnemyShotgunAttack(
    enemy: Enemy,
    store: ReturnType<typeof useGameStore.getState>
  ): void {
    const enemyFrom = new THREE.Vector3(enemy.position.x, 1.5, enemy.position.z)
    const dirToPlayer = new THREE.Vector3(
      this.playerPos.x - enemy.position.x,
      0,
      this.playerPos.z - enemy.position.z
    ).normalize()

    const worldUp = new THREE.Vector3(0, 1, 0)
    const right = new THREE.Vector3().crossVectors(dirToPlayer, worldUp).normalize()
    const localUp = new THREE.Vector3().crossVectors(right, dirToPlayer).normalize()

    let totalDamage = 0
    for (let i = 0; i < enemy.weaponPellets; i++) {
      const angleOff = (Math.random() - 0.5) * 0.12
      const vertOff = (Math.random() - 0.5) * 0.12
      const pelletDir = dirToPlayer.clone()
        .add(right.clone().multiplyScalar(angleOff))
        .add(localUp.clone().multiplyScalar(vertOff))
        .normalize()

      const raycaster = new THREE.Raycaster()
      raycaster.set(enemyFrom, pelletDir)
      const intersections = raycaster.intersectObjects(
        this.scene.children.filter((c) => c !== enemy.mesh), true
      )
      const hitDist = intersections.length > 0 ? intersections[0].distance : enemy.weaponRange

      const falloff = Math.max(0.2, 1 - hitDist / enemy.weaponRange)
      const dmg = Math.round(enemy.weaponPelletDamage * falloff)
      totalDamage += dmg

      const enemyTo = enemyFrom.clone().add(pelletDir.clone().multiplyScalar(Math.min(hitDist, enemy.weaponRange)))
      this.tracer.addEnemyTracer(enemyFrom, enemyTo, enemy.weaponType)
    }

    if (totalDamage > 0) {
      store.damagePlayer(totalDamage)
      this.audio.playPlayerHurt()
      this.damageFlashTimer = 0.3; this.shakeTimer = 0.15; this.shakeIntensity = 0.3
      this.onDamageFlash?.(true)
    }
  }

  private updateEffects(dt: number): void {
    this.tracer.update(dt)
    this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt)
    this.shakeTimer = Math.max(0, this.shakeTimer - dt)
    if (this.damageFlashTimer <= 0) { this.onDamageFlash?.(false) }
  }

  private render(): void {
    if (this.shakeTimer > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity * 2
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 2
      this.renderer.setRenderTarget(this.worldTarget)
      this.renderer.render(this.scene, this.camera)
      this.camera.position.x = this.playerPos.x
      this.camera.position.y = this.playerPos.y
    } else {
      this.renderer.setRenderTarget(this.worldTarget)
      this.renderer.render(this.scene, this.camera)
    }
    this.renderer.setRenderTarget(null)
    this.renderer.render(this.postScene, this.postCamera)
    this.renderer.autoClear = false
    this.renderer.clearDepth()
    this.renderer.render(this.weaponScene, this.weaponCamera)
    this.renderer.autoClear = true
  }

  resize(): void { this.handleResize() }

  destroy(): void {
    window.removeEventListener('resize', this.handleResize)
    if (this.animFrameId !== null) cancelAnimationFrame(this.animFrameId)
    this.audio.destroy()
    this.worldTarget.dispose()
    this.renderer.dispose()
  }
}
