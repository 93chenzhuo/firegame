import * as THREE from 'three'
import { WeaponType } from './constants'

interface Tracer {
  mesh: THREE.Mesh
  life: number
}

const TRACER_LIFETIME = 0.3
const TRACER_THICKNESS = 0.06

const playerMat = new THREE.MeshBasicMaterial({
  color: 0xffff44,
  transparent: true,
  opacity: 1,
  depthTest: true,
  depthWrite: false,
})

const ENEMY_WEAPON_TRACER_COLORS: Record<WeaponType, number> = {
  [WeaponType.DAGGER]: 0xff0000,
  [WeaponType.PISTOL]: 0xff6644,
  [WeaponType.SMG]: 0xff4444,
  [WeaponType.SHOTGUN]: 0xffaa22,
}

export class BulletTracer {
  private scene: THREE.Scene
  private tracers: Tracer[] = []

  constructor(scene: THREE.Scene) {
    this.scene = scene
  }

  private createPlayerTracerMesh(): THREE.Mesh {
    const geo = new THREE.BoxGeometry(1, TRACER_THICKNESS, TRACER_THICKNESS)
    return new THREE.Mesh(geo, playerMat.clone())
  }

  private createEnemyTracerMesh(weaponType: WeaponType): THREE.Mesh {
    const color = ENEMY_WEAPON_TRACER_COLORS[weaponType] ?? 0xff4444
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 1,
      depthTest: true,
      depthWrite: false,
    })
    const geo = new THREE.BoxGeometry(1, TRACER_THICKNESS * 1.5, TRACER_THICKNESS * 1.5)
    return new THREE.Mesh(geo, mat)
  }

  addPlayerTracer(from: THREE.Vector3, to: THREE.Vector3): void {
    const mesh = this.createPlayerTracerMesh()
    this.positionTracer(mesh, from, to)
    this.scene.add(mesh)
    this.tracers.push({ mesh, life: TRACER_LIFETIME })
  }

  addEnemyTracer(from: THREE.Vector3, to: THREE.Vector3, weaponType: WeaponType): void {
    const mesh = this.createEnemyTracerMesh(weaponType)
    this.positionTracer(mesh, from, to)
    this.scene.add(mesh)
    this.tracers.push({ mesh, life: TRACER_LIFETIME * 1.3 })
  }

  addEnemyTracerLegacy(from: THREE.Vector3, to: THREE.Vector3): void {
    this.addEnemyTracer(from, to, WeaponType.SMG)
  }

  private positionTracer(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3): void {
    const direction = new THREE.Vector3().subVectors(to, from)
    const length = direction.length()
    if (length < 0.01) return

    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5)
    mesh.position.copy(mid)

    direction.normalize()
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(1, 0, 0),
      direction
    )

    mesh.scale.x = length
  }

  update(dt: number): void {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i]
      t.life -= dt
      if (t.life <= 0) {
        this.scene.remove(t.mesh)
        t.mesh.geometry.dispose()
        ;(t.mesh.material as THREE.Material).dispose()
        this.tracers.splice(i, 1)
      } else {
        const alpha = Math.min(1, t.life / 0.15)
        ;(t.mesh.material as THREE.MeshBasicMaterial).opacity = alpha
      }
    }
  }

  clear(): void {
    for (const t of this.tracers) {
      this.scene.remove(t.mesh)
      t.mesh.geometry.dispose()
      ;(t.mesh.material as THREE.Material).dispose()
    }
    this.tracers = []
  }
}
