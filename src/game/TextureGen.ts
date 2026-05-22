import * as THREE from 'three'

function createPixelTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  draw(ctx)
  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.NearestFilter
  texture.magFilter = THREE.NearestFilter
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  return texture
}

export function createBrickTexture(): THREE.CanvasTexture {
  return createPixelTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#c4a87c'
    ctx.fillRect(0, 0, 64, 64)
    for (let y = 0; y < 64; y += 8) {
      for (let x = y % 16 === 0 ? 0 : 4; x < 64; x += 8) {
        const r = 195 + Math.random() * 30
        const g = 160 + Math.random() * 25
        const b = 110 + Math.random() * 25
        ctx.fillStyle = `rgb(${r},${g},${b})`
        ctx.fillRect(x + 1, y + 1, 6, 6)
        const mr = 165 + Math.random() * 20
        const mg = 130 + Math.random() * 15
        const mb = 85 + Math.random() * 15
        ctx.fillStyle = `rgb(${mr},${mg},${mb})`
        ctx.fillRect(x, y, 8, 1)
        ctx.fillRect(x, y + 7, 8, 1)
        ctx.fillRect(x, y, 1, 8)
        ctx.fillRect(x + 7, y, 1, 8)
      }
    }
  })
}

export function createFloorTexture(): THREE.CanvasTexture {
  return createPixelTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#d4b884'
    ctx.fillRect(0, 0, 64, 64)
    for (let y = 0; y < 64; y += 16) {
      for (let x = 0; x < 64; x += 16) {
        const r = 210 + Math.random() * 20
        const g = 175 + Math.random() * 20
        const b = 120 + Math.random() * 20
        ctx.fillStyle = `rgb(${r},${g},${b})`
        ctx.fillRect(x, y, 16, 16)
        ctx.fillStyle = '#dcc898'
        ctx.fillRect(x + 1, y + 1, 14, 14)
        ctx.fillStyle = '#e4d4a8'
        ctx.fillRect(x + 2, y + 2, 12, 12)
      }
    }
  })
}

export function createCeilingTexture(): THREE.CanvasTexture {
  return createPixelTexture(64, 64, (ctx) => {
    const skyR = 180 + Math.random() * 20
    const skyG = 150 + Math.random() * 15
    const skyB = 110 + Math.random() * 10
    ctx.fillStyle = `rgb(${skyR},${skyG},${skyB})`
    ctx.fillRect(0, 0, 64, 64)
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        const r = 190 + Math.random() * 15
        const g = 158 + Math.random() * 12
        const b = 120 + Math.random() * 8
        ctx.fillStyle = `rgb(${r},${g},${b})`
        ctx.fillRect(x, y, 8, 8)
        ctx.fillStyle = '#b89860'
        ctx.fillRect(x + 1, y + 1, 6, 6)
      }
    }
  })
}

export function createEnemyTexture(color: string): THREE.CanvasTexture {
  return createPixelTexture(32, 32, (ctx) => {
    ctx.fillStyle = color
    ctx.fillRect(10, 6, 12, 10)
    ctx.fillStyle = '#ffcc99'
    ctx.fillRect(12, 4, 8, 4)
    ctx.fillStyle = color
    ctx.fillRect(8, 16, 4, 12)
    ctx.fillRect(20, 16, 4, 12)
    ctx.fillStyle = '#333'
    ctx.fillRect(12, 6, 2, 2)
    ctx.fillRect(18, 6, 2, 2)
    ctx.fillStyle = '#000'
    ctx.fillRect(14, 10, 4, 1)
    ctx.fillStyle = color
    ctx.fillRect(4, 8, 4, 2)
    ctx.fillRect(24, 8, 4, 2)
  })
}

export function createWeaponTexture(): THREE.CanvasTexture {
  return createPixelTexture(64, 32, (ctx) => {
    ctx.fillStyle = '#7a6040'
    ctx.fillRect(24, 4, 16, 20)
    ctx.fillStyle = '#6b5030'
    ctx.fillRect(26, 6, 12, 16)
    ctx.fillStyle = '#8a6e4a'
    ctx.fillRect(20, 0, 8, 8)
    ctx.fillStyle = '#5a3e20'
    ctx.fillRect(22, 2, 4, 4)
    ctx.fillStyle = '#9a7e5a'
    ctx.fillRect(38, 14, 8, 4)
    ctx.fillStyle = '#7a6040'
    ctx.fillRect(28, 24, 8, 8)
    ctx.fillStyle = '#6b5030'
    ctx.fillRect(30, 28, 4, 4)
  })
}
