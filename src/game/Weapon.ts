import * as THREE from 'three'
import { WeaponType, WEAPON_CONFIGS } from './constants'

export enum WeaponAnim {
  IDLE = 'IDLE',
  FIRE = 'FIRE',
  RELOAD = 'RELOAD',
  SLASH = 'SLASH',
  HEAVY = 'HEAVY',
}

function makeBox(w: number, h: number, d: number, color: number): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d)
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.3 })
  return new THREE.Mesh(geo, mat)
}

export class Weapon {
  weaponGroup: THREE.Group
  private gunGroup: THREE.Group
  private muzzleFlash: THREE.PointLight
  muzzleFlashMesh: THREE.Mesh

  private fireTimer: number
  private muzzleFlashTimer: number

  anim: WeaponAnim = WeaponAnim.IDLE
  private reloadTimer: number
  private animTime: number

  private basePosition = new THREE.Vector3()
  private baseRotation = new THREE.Euler()

  readonly weaponType: WeaponType

  constructor(weaponType: WeaponType) {
    this.weaponType = weaponType
    this.fireTimer = 0
    this.reloadTimer = 0
    this.animTime = 0

    this.weaponGroup = new THREE.Group()
    this.gunGroup = new THREE.Group()

    switch (weaponType) {
      case WeaponType.DAGGER: this.buildDaggerModel(); break
      case WeaponType.PISTOL: this.buildPistolModel(); break
      case WeaponType.SMG: this.buildSMGModel(); break
      case WeaponType.SHOTGUN: this.buildShotgunModel(); break
    }

    this.weaponGroup.add(this.gunGroup)

    this.muzzleFlash = new THREE.PointLight(0xffcc44, 0, 6)
    this.muzzleFlash.position.set(0, 0.03, -1.4)
    this.muzzleFlash.visible = false
    this.weaponGroup.add(this.muzzleFlash)

    this.muzzleFlashMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.2),
      new THREE.MeshBasicMaterial({
        color: 0xffdd88,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthTest: false,
        depthWrite: false,
      })
    )
    this.muzzleFlashMesh.position.set(0, 0.03, -1.45)
    this.muzzleFlashMesh.visible = false
    this.weaponGroup.add(this.muzzleFlashMesh)

    this.muzzleFlashTimer = 0
  }

  private buildDaggerModel(): void {
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xccccdd, roughness: 0.2, metalness: 0.9 })
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.02), bladeMat)
    blade.position.set(0, 0.25, -0.55); this.gunGroup.add(blade)
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.15, 0.02), bladeMat)
    tip.position.set(0, 0.6, -0.55); this.gunGroup.add(tip)
    const guardMat = new THREE.MeshStandardMaterial({ color: 0x8B7355, roughness: 0.6, metalness: 0.5 })
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), guardMat)
    guard.position.set(0, -0.06, -0.55); this.gunGroup.add(guard)
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.9, metalness: 0.1 })
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 0.05), handleMat)
    handle.position.set(0, -0.25, -0.55); this.gunGroup.add(handle)
    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.07), guardMat)
    pommel.position.set(0, -0.44, -0.55); this.gunGroup.add(pommel)
  }

  private buildPistolModel(): void {
    const barrel = makeBox(0.07, 0.07, 0.45, 0x555544)
    barrel.position.set(0, 0.03, -1.0); this.gunGroup.add(barrel)
    const barrelTip = makeBox(0.08, 0.08, 0.06, 0x444433)
    barrelTip.position.set(0, 0.03, -1.26); this.gunGroup.add(barrelTip)
    const frame = makeBox(0.13, 0.14, 0.55, 0x666655)
    frame.position.set(0, -0.02, -0.6); this.gunGroup.add(frame)
    const cylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.15, 8),
      new THREE.MeshStandardMaterial({ color: 0x777766, roughness: 0.3, metalness: 0.6 })
    ); cylinder.rotation.x = Math.PI / 2; cylinder.position.set(0, 0.0, -0.52); this.gunGroup.add(cylinder)
    const hammer = makeBox(0.04, 0.06, 0.09, 0x888877)
    hammer.position.set(0, 0.11, -0.32); this.gunGroup.add(hammer)
    const sightFront = makeBox(0.02, 0.05, 0.03, 0x999988)
    sightFront.position.set(0, 0.13, -1.08); this.gunGroup.add(sightFront)
    const sightRear = makeBox(0.02, 0.06, 0.04, 0x999988)
    sightRear.position.set(0, 0.14, -0.25); this.gunGroup.add(sightRear)
    const grip = makeBox(0.1, 0.3, 0.14, 0x555544)
    grip.position.set(0, -0.25, -0.3); grip.rotation.x = 0.45; this.gunGroup.add(grip)
    const triggerGuard = makeBox(0.11, 0.05, 0.12, 0x555544)
    triggerGuard.position.set(0, -0.14, -0.2); this.gunGroup.add(triggerGuard)
    const trigger = makeBox(0.03, 0.07, 0.03, 0x777766)
    trigger.position.set(0, -0.11, -0.18); this.gunGroup.add(trigger)
  }

  private buildSMGModel(): void {
    const rec = makeBox(0.15, 0.08, 0.6, 0x998866)
    rec.position.set(0, 0.01, 0.05); this.gunGroup.add(rec)
    const body = makeBox(0.12, 0.18, 0.9, 0x666655)
    body.position.set(0, 0, -0.5); this.gunGroup.add(body)
    const slide = makeBox(0.13, 0.11, 0.65, 0x777766)
    slide.position.set(0, 0.1, -0.45); this.gunGroup.add(slide)
    const slideTop = makeBox(0.1, 0.04, 0.5, 0x888877)
    slideTop.position.set(0, 0.18, -0.425); this.gunGroup.add(slideTop)
    const sightFront = makeBox(0.02, 0.06, 0.04, 0x999988)
    sightFront.position.set(0, 0.23, -0.75); this.gunGroup.add(sightFront)
    const sightRear = makeBox(0.02, 0.07, 0.05, 0x999988)
    sightRear.position.set(0, 0.24, -0.25); this.gunGroup.add(sightRear)
    const barrel = makeBox(0.05, 0.05, 0.5, 0x555544)
    barrel.position.set(0, 0.025, -0.95); this.gunGroup.add(barrel)
    const barrelTip = makeBox(0.07, 0.07, 0.08, 0x444433)
    barrelTip.position.set(0, 0.025, -1.25); this.gunGroup.add(barrelTip)
    const grip = makeBox(0.1, 0.3, 0.15, 0x555544)
    grip.position.set(0, -0.25, -0.3); grip.rotation.x = 0.45; this.gunGroup.add(grip)
    const mag = makeBox(0.07, 0.275, 0.1, 0x444433)
    mag.position.set(0, -0.35, -0.225); this.gunGroup.add(mag)
    const triggerGuard = makeBox(0.11, 0.05, 0.13, 0x555544)
    triggerGuard.position.set(0, -0.15, -0.175); this.gunGroup.add(triggerGuard)
    const trigger = makeBox(0.03, 0.08, 0.03, 0x777766)
    trigger.position.set(0, -0.12, -0.16); this.gunGroup.add(trigger)
    const stock = makeBox(0.09, 0.2, 0.25, 0x555544)
    stock.position.set(0, -0.07, 0.275); this.gunGroup.add(stock)
  }

  private buildShotgunModel(): void {
    const barrel = makeBox(0.09, 0.09, 1.5, 0x555544)
    barrel.position.set(0, 0.04, -1.2); this.gunGroup.add(barrel)
    const barrelTip = makeBox(0.11, 0.11, 0.08, 0x444433)
    barrelTip.position.set(0, 0.04, -1.99); this.gunGroup.add(barrelTip)
    const receiver = makeBox(0.14, 0.16, 0.7, 0x666655)
    receiver.position.set(0, -0.01, -0.5); this.gunGroup.add(receiver)
    const pumpGrip = makeBox(0.12, 0.1, 0.2, 0x5a4a3a)
    pumpGrip.position.set(0, -0.05, -0.85); this.gunGroup.add(pumpGrip)
    const sightFront = makeBox(0.02, 0.04, 0.03, 0x999988)
    sightFront.position.set(0, 0.13, -1.85); this.gunGroup.add(sightFront)
    const sightRear = makeBox(0.02, 0.05, 0.04, 0x999988)
    sightRear.position.set(0, 0.14, -0.2); this.gunGroup.add(sightRear)
    const grip = makeBox(0.11, 0.28, 0.15, 0x555544)
    grip.position.set(0, -0.23, -0.28); grip.rotation.x = 0.4; this.gunGroup.add(grip)
    const stock = makeBox(0.1, 0.18, 0.3, 0x5a4a3a)
    stock.position.set(0, -0.05, 0.3); this.gunGroup.add(stock)
    const triggerGuard = makeBox(0.12, 0.05, 0.13, 0x555544)
    triggerGuard.position.set(0, -0.14, -0.15); this.gunGroup.add(triggerGuard)
    const trigger = makeBox(0.03, 0.07, 0.03, 0x777766)
    trigger.position.set(0, -0.11, -0.13); this.gunGroup.add(trigger)
  }

  update(dt: number): void {
    this.fireTimer = Math.max(0, this.fireTimer - dt)
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleFlash.intensity = 0; this.muzzleFlash.visible = false
        this.muzzleFlashMesh.visible = false
        ;(this.muzzleFlashMesh.material as THREE.MeshBasicMaterial).opacity = 0
      }
    }
    switch (this.anim) {
      case WeaponAnim.IDLE: this.animTime += dt; break
      case WeaponAnim.FIRE:
        this.animTime += dt
        if (this.animTime > 0.1) { this.anim = WeaponAnim.IDLE; this.animTime = 0 }
        break
      case WeaponAnim.SLASH:
        this.animTime += dt
        if (this.animTime > 0.25) { this.anim = WeaponAnim.IDLE; this.animTime = 0 }
        break
      case WeaponAnim.HEAVY:
        this.animTime += dt
        if (this.animTime > 0.4) { this.anim = WeaponAnim.IDLE; this.animTime = 0 }
        break
      case WeaponAnim.RELOAD:
        this.reloadTimer += dt
        const cfg = WEAPON_CONFIGS[this.weaponType]
        if (this.reloadTimer >= (cfg.reloadTime ?? 2)) {
          this.anim = WeaponAnim.IDLE; this.animTime = 0; this.reloadTimer = 0
        }
        break
    }
    this.applyAnimation()
  }

  private applyAnimation(): void {
    const gun = this.weaponGroup
    const pos = this.basePosition.clone()
    const rot = this.baseRotation.clone()
    switch (this.anim) {
      case WeaponAnim.IDLE:
        pos.y += Math.sin(this.animTime * 2) * 0.008
        pos.x += Math.cos(this.animTime * 1.7) * 0.005
        break
      case WeaponAnim.FIRE:
        pos.z += (1 - this.animTime / 0.1) * 0.12
        rot.x += (1 - this.animTime / 0.1) * 0.2
        break
      case WeaponAnim.SLASH: {
        const t = this.animTime / 0.25
        pos.x -= Math.sin(t * Math.PI) * 0.3; rot.z += t * 0.6
        break
      }
      case WeaponAnim.HEAVY: {
        const t = this.animTime / 0.4
        if (t < 0.3) { rot.x -= (t / 0.3) * 1.2; pos.y += (t / 0.3) * 0.2; pos.z -= (t / 0.3) * 0.3 }
        else { const s = (t - 0.3) / 0.7; rot.x -= (1 - s) * 1.2; rot.x += s * 0.4; pos.y += (1 - s) * 0.2; pos.z -= (1 - s) * 0.3; pos.z += s * 0.5 }
        break
      }
      case WeaponAnim.RELOAD: {
        const cfg = WEAPON_CONFIGS[this.weaponType]; const rd = cfg.reloadTime ?? 2
        const t = this.reloadTimer / rd
        if (t < 0.3) { const s = t / 0.3; pos.y -= s * 0.6; pos.z += s * 0.4; rot.x += s * 0.8 }
        else if (t < 0.7) { pos.y -= 0.6; pos.z += 0.4; rot.x += 0.8 }
        else { const s = (t - 0.7) / 0.3; pos.y -= (1 - s) * 0.6; pos.z += (1 - s) * 0.4; rot.x += (1 - s) * 0.8 }
        break
      }
    }
    gun.position.copy(pos); gun.rotation.copy(rot)
  }

  setBaseTransform(pos: THREE.Vector3, rot: THREE.Euler): void {
    this.basePosition.copy(pos); this.baseRotation.copy(rot)
    this.weaponGroup.position.copy(pos); this.weaponGroup.rotation.copy(rot)
  }

  canFire(): boolean {
    if (this.weaponType === WeaponType.DAGGER) return this.fireTimer <= 0 && this.anim === WeaponAnim.IDLE
    return this.fireTimer <= 0 && this.anim !== WeaponAnim.RELOAD
  }

  fire(): void {
    const cfg = WEAPON_CONFIGS[this.weaponType]
    this.fireTimer = cfg.fireRate ?? cfg.attackRate ?? 0.4
    this.anim = WeaponAnim.FIRE; this.animTime = 0
    if (this.weaponType !== WeaponType.DAGGER) {
      this.muzzleFlash.intensity = 5; this.muzzleFlash.visible = true
      this.muzzleFlashMesh.visible = true
      ;(this.muzzleFlashMesh.material as THREE.MeshBasicMaterial).opacity = 1
      this.muzzleFlashTimer = 0.06
    }
  }

  slash(): void {
    const cfg = WEAPON_CONFIGS[WeaponType.DAGGER]
    this.fireTimer = cfg.attackRate!; this.anim = WeaponAnim.SLASH; this.animTime = 0
  }

  heavySlash(): void {
    const cfg = WEAPON_CONFIGS[WeaponType.DAGGER]
    this.fireTimer = cfg.heavyRate!; this.anim = WeaponAnim.HEAVY; this.animTime = 0
  }

  startReload(): void {
    if (this.anim === WeaponAnim.RELOAD) return
    if (this.weaponType === WeaponType.DAGGER) return
    this.anim = WeaponAnim.RELOAD; this.animTime = 0; this.reloadTimer = 0
  }

  isReloading(): boolean { return this.anim === WeaponAnim.RELOAD }
}
