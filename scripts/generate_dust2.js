// 基于 CS dust2 真实结构程序生成高精度地图网格
// 参照来源: johnsto.co.uk 制作记录 + totalcsgo callouts 交互地图
const W = 80
const H = 48

// 初始化全空地
const grid = []
for (let y = 0; y < H; y++) {
  grid[y] = '.'.repeat(W)
}

// ==================== 工具函数 ====================
function wall(x1, y1, x2, y2) {
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      if (y >= 0 && y < H && x >= 0 && x < W) {
        const row = grid[y].split('')
        row[x] = '#'
        grid[y] = row.join('')
      }
    }
  }
}

function hWall(x, y, len) { wall(x, y, x + len - 1, y) }
function vWall(x, y, len) { wall(x, y, x, y + len - 1) }
function door(x, y, w) {
  for (let dx = 0; dx < w; dx++) {
    if (y >= 0 && y < H && x + dx >= 0 && x + dx < W) {
      const row = grid[y].split('')
      row[x + dx] = '.'
      grid[y] = row.join('')
    }
  }
}

// ==================== 外部边界 ====================
wall(0, 0, W - 1, 0)
wall(0, H - 1, W - 1, H - 1)
wall(0, 0, 0, H - 1)
wall(W - 1, 0, W - 1, H - 1)

// ==================== T 出生区（底部） ====================
const T_SPAWN_Y1 = H - 7
const T_SPAWN_X_C = Math.floor(W / 2)

wall(T_SPAWN_X_C - 14, T_SPAWN_Y1, T_SPAWN_X_C + 14, T_SPAWN_Y1)
vWall(T_SPAWN_X_C - 14, T_SPAWN_Y1, H - 1 - T_SPAWN_Y1 - 1)
vWall(T_SPAWN_X_C + 14, T_SPAWN_Y1, H - 1 - T_SPAWN_Y1 - 1)
// T 平台
wall(T_SPAWN_X_C - 5, T_SPAWN_Y1 + 1, T_SPAWN_X_C + 5, T_SPAWN_Y1 + 1)
// T 出口
door(T_SPAWN_X_C - 4, T_SPAWN_Y1, 9)

// ==================== CT 出生区（顶部） ====================
wall(12, 4, W - 13, 4)
vWall(12, 1, 4)
vWall(W - 13, 1, 4)
door(30, 4, 20)
// CT 箱子掩体
wall(15, 2, 18, 2)
wall(W - 16, 2, W - 19, 2)

// ==================== 中门（Double Doors） ====================
const MID_X = Math.floor(W / 2)
vWall(MID_X - 5, 8, H - 18)
vWall(MID_X + 5, 8, H - 18)
hWall(MID_X - 5, 8, 11)
hWall(MID_X - 5, 10, 11)

// 中门双开门
wall(MID_X - 5, 12, MID_X + 5, 22)
door(MID_X - 2, 12, 5)
door(MID_X - 2, 20, 5)

// ==================== A 大（Long A） ====================
vWall(12, 10, 20)
// A 大门区域
wall(2, 15, 11, 19)
wall(2, 15, 11, 15)
door(3, 15, 8)
hWall(2, 19, 10)
// A 长门后通道
wall(2, 22, 11, 22)
wall(2, 24, 11, 24)

// ==================== B 洞（Tunnels） ====================
const TUNNEL_X = W - 14
vWall(TUNNEL_X, 15, 20)
// B 洞入口
wall(TUNNEL_X, 14, W - 2, 14)
door(TUNNEL_X + 2, 14, W - TUNNEL_X - 4)
// B 洞上段
hWall(TUNNEL_X, 16, 5)
hWall(TUNNEL_X, 18, 5)
// B 出口
wall(TUNNEL_X, 10, W - 2, 11)
door(TUNNEL_X + 2, 10, W - TUNNEL_X - 4)

// ==================== A 雷区 ====================
wall(5, 6, 22, 6)
wall(5, 9, 22, 9)
vWall(22, 6, 4)
// A 箱子
wall(8, 7, 11, 7)
wall(17, 7, 20, 7)
wall(8, 8, 11, 8)

// ==================== B 雷区 ====================
const B_X = W - 23
wall(B_X, 6, W - 7, 6)
wall(B_X, 11, W - 7, 11)
vWall(B_X, 6, 6)
// B 平台
wall(W - 11, 7, W - 7, 9)
// B 窗户
door(B_X - 1, 7, 3)
// B 箱子
wall(B_X + 4, 10, B_X + 8, 10)

// ==================== 猫道（Catwalk/Short A） ====================
hWall(MID_X - 3, 6, 7)
vWall(MID_X - 7, 7, 2)
vWall(MID_X + 4, 7, 2)
// CT 到中门主干猫道
hWall(24, 8, MID_X - 28)
hWall(MID_X + 5, 8, 56 - MID_X - 5)

// ==================== CT 斜坡 ====================
vWall(19, 5, 2)

// ==================== Pit ====================
wall(2, 28, 7, 28)
vWall(2, 27, 3)
vWall(7, 27, 3)

// ==================== T 通向 B 洞 ====================
vWall(TUNNEL_X - 4, T_SPAWN_Y1 - 2, 3)

// ==================== 通路清理 ====================
// 中门下方到T
wall(MID_X - 5, T_SPAWN_Y1, MID_X - 5, T_SPAWN_Y1)
door(MID_X - 3, T_SPAWN_Y1, 7)

// 验证每行长度
let ok = true
for (let y = 0; y < H; y++) {
  if (grid[y].length !== W) {
    console.error(`Row ${y} length mismatch: ${grid[y].length} (expected ${W})`)
    ok = false
  }
}

// 输出
console.log('  [')
for (let y = 0; y < H; y++) {
  const comma = y < H - 1 ? ',' : ''
  console.log(`  '${grid[y]}'${comma}`)
}
console.log('  ]')
