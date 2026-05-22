## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["index.html<br/>入口页面"]
        B["Main Menu<br/>主菜单模块"]
        C["Game Core<br/>游戏核心引擎"]
        D["HUD<br/>UI 叠加层"]
        E["Result Screen<br/>结算界面"]
    end

    subgraph "游戏引擎层"
        F["Three.js<br/>3D 渲染引擎"]
        G["Player Controller<br/>玩家控制器"]
        H["Enemy AI<br/>敌人 AI 系统"]
        I["Physics & Collision<br/>碰撞检测"]
        J["Weapon System<br/>武器系统"]
        K["Audio Manager<br/>音效管理"]
    end

    subgraph "资源层"
        L["Pixel Textures<br/>像素纹理(程序生成)"]
        M["8-bit SFX<br/>音效(Web Audio API 合成)"]
        N["Map Data<br/>迷宫地图数据"]
    end

    A --> B
    B --> C
    C --> F
    C --> G
    C --> H
    C --> I
    C --> J
    C --> K
    C --> D
    D --> E
    F --> L
    K --> M
    I --> N
    H --> N
```

## 2. 技术选型

| 层级 | 技术 | 选型理由 |
|------|------|----------|
| 构建工具 | Vite 5 | 极速开发体验，原生 ES Module，开箱即用 |
| 3D 渲染 | Three.js r170+ | 最成熟的 WebGL 3D 库，社区活跃，文档丰富 |
| 语言 | TypeScript | 类型安全，提升代码质量和可维护性 |
| 样式 | CSS3 (纯 CSS) | 游戏 UI 通过 CSS 覆盖在 Canvas 上层 |
| 音效 | Web Audio API | 原生浏览器 API，可程序合成 8-bit 音效，无需外部音频文件 |
| 纹理 | Canvas 2D 程序生成 | 用 Canvas API 程序绘制像素纹理，无需额外资源文件 |
| 打包 | Vite (Rollup) | 生产构建优化，Tree-shaking |

**不使用后端**：游戏为纯前端单页应用，无需服务端。

## 3. 项目目录结构

```
pixel-arena/
├── index.html              # 入口 HTML
├── package.json
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── main.ts             # 应用入口，初始化游戏
│   ├── core/
│   │   ├── Game.ts          # 游戏主循环与状态管理
│   │   ├── InputManager.ts  # 键盘/鼠标输入管理
│   │   ├── SceneManager.ts  # 场景切换（菜单/游戏/结算）
│   │   └── AudioManager.ts  # Web Audio API 音效管理
│   ├── player/
│   │   ├── Player.ts        # 玩家实体（位置、血量、状态）
│   │   ├── PlayerController.ts  # 第一人称移动控制
│   │   └── Weapon.ts        # 武器系统（射击、换弹、弹药）
│   ├── enemy/
│   │   ├── Enemy.ts         # 敌人基类
│   │   ├── EnemyAI.ts      # 敌人 AI 状态机
│   │   ├── PatrolEnemy.ts   # 巡逻兵
│   │   ├── GuardEnemy.ts    # 守卫
│   │   ├── AssaultEnemy.ts  # 突击兵
│   │   └── EliteEnemy.ts    # 精英兵
│   ├── world/
│   │   ├── MazeGenerator.ts # 迷宫生成算法（DFS/递归分割）
│   │   ├── MazeMap.ts       # 迷宫地图数据结构和渲染
│   │   └── CollisionSystem.ts # AABB 碰撞检测
│   ├── render/
│   │   ├── Renderer.ts      # Three.js 渲染器封装
│   │   ├── TextureGen.ts    # 像素纹理程序生成
│   │   ├── PixelEffect.ts   # 像素化后处理效果
│   │   └── ParticleSystem.ts # 粒子效果（枪口火焰、命中火花）
│   ├── ui/
│   │   ├── HUD.ts           # 游戏内 HUD（血量、弹药、击杀数）
│   │   ├── Crosshair.ts     # 准星
│   │   ├── MainMenu.ts      # 主菜单 UI
│   │   ├── ResultScreen.ts  # 结算界面 UI
│   │   └── DamageEffect.ts  # 受击屏幕效果
│   └── utils/
│       ├── math.ts          # 数学工具函数
│       └── constants.ts     # 游戏常量配置
└── public/
    └── (空，所有资源程序生成)
```

## 4. 核心模块设计

### 4.1 游戏主循环 (Game.ts)

```
初始化 → [输入处理 → 逻辑更新 → 渲染] → 循环 (requestAnimationFrame, 目标 60FPS)
```

- 使用 `requestAnimationFrame` 驱动
- Delta Time 时间步长，保证不同帧率下游戏速度一致
- 状态机管理：`MENU` → `PLAYING` → `GAME_OVER`

### 4.2 玩家控制器 (PlayerController.ts)

| 操作 | 输入 | 实现方式 |
|------|------|----------|
| 移动(前后左右) | W/A/S/D | 基于摄像机朝向的向量计算，Three.js FirstPersonControls 思路 |
| 视角旋转 | 鼠标移动 | Pointer Lock API，欧拉角(pitch/yaw)控制 |
| 射击 | 鼠标左键 | Raycaster 射线检测 |
| 换弹 | F 键 | 弹药状态机(READY/SHOOTING/RELOADING) |
| 跳跃 | 空格键 | 垂直速度 + 重力模拟 |

### 4.3 武器系统 (Weapon.ts)

- **弹药**：弹匣 30 发，备弹无限
- **射速**：每秒 10 发（100ms 间隔）
- **换弹时间**：2 秒
- **伤害**：30 点/发
- **检测方式**：Three.js Raycaster，从摄像机位置向前发射射线
- **命中判定**：射线与敌人 AABB 碰撞检测

### 4.4 敌人 AI 状态机 (EnemyAI.ts)

```
IDLE → PATROL → ALERT → CHASE → ATTACK
                     ↑        ↓
                   SEARCH ←──┘
```

| 状态 | 行为 |
|------|------|
| IDLE | 初始待机，等待游戏开始 |
| PATROL | 沿预设路径点移动，速度 2 单位/秒 |
| ALERT | 听到枪声进入警觉状态 |
| SEARCH | 向声源位置移动调查，10 秒无发现返回巡逻 |
| CHASE | 向玩家位置移动追击，速度 3-6 单位/秒 |
| ATTACK | 到达射程内，以 1 秒间隔攻击玩家 |

- **视野检测**：每 0.2 秒检测玩家是否在敌人前方 120° 扇形视野和 15 单位距离内
- **视线检测**：Raycaster 检测玩家和敌人之间是否有墙壁遮挡
- **路径寻找**：简化 A* 寻路，在迷宫网格上计算最短路径

### 4.5 迷宫生成 (MazeGenerator.ts)

- **算法**：递归分割法 (Recursive Division)
- **规模**：20×20 网格单元，每个单元 3×3 世界单位
- **生成流程**：
  1. 初始化全空区域
  2. 随机选择水平或垂直方向画墙（预留通道）
  3. 递归分割子区域直至最小尺寸
  4. 额外打通部分墙壁增加连通性
  5. 在地图固定位置放置敌人出生点

### 4.6 像素纹理生成 (TextureGen.ts)

所有纹理均用 Canvas 2D API 程序生成，无需外部图片文件：

| 纹理 | 分辨率 | 生成方式 |
|------|--------|----------|
| 砖墙 | 64×64 | 逐像素绘制砖块图案，加随机色彩偏移模拟像素风 |
| 石墙 | 64×64 | 灰色调随机石块拼接 |
| 地砖 | 64×64 | 方格地板图案 |
| 天花板 | 64×64 | 深色网格图案 |
| 敌人精灵 | 32×32 | 像素小人（红/蓝/黄/紫四色） |
| 武器 | 128×64 | 像素手枪轮廓 |

### 4.7 像素化后处理 (PixelEffect.ts)

- 将 Three.js 渲染结果以低分辨率（如 320×180 或 640×360）渲染到 RenderTarget
- 再用 nearest-neighbor 采样放大到屏幕分辨率
- 实现复古低分辨率 3D 游戏的像素质感

### 4.8 音效系统 (AudioManager.ts)

- 使用 Web Audio API 的 OscillatorNode + GainNode 合成 8-bit 音效
- 不需要任何外部音频文件
- 音效类型：
  - 枪声：短促方波 + 噪声
  - 换弹：机械咔嗒（低频脉冲）
  - 命中/受伤：噪声爆发
  - 背景音乐：简单的旋律循环（可选）

## 5. 数据模型

### 5.1 玩家数据

```typescript
interface PlayerState {
  health: number;        // 0-100
  maxHealth: number;     // 100
  position: Vec3;        // 世界坐标
  rotation: Vec2;        // pitch, yaw
  ammo: number;          // 当前弹匣子弹 0-30
  maxAmmo: number;       // 30
  isReloading: boolean;
  killCount: number;
  isAlive: boolean;
}
```

### 5.2 敌人数据

```typescript
interface EnemyState {
  id: number;
  type: EnemyType;       // PATROL | GUARD | ASSAULT | ELITE
  health: number;        // 0-100
  maxHealth: number;     // 100
  position: Vec3;
  state: AIState;        // IDLE | PATROL | ALERT | SEARCH | CHASE | ATTACK | DEAD
  patrolPath: Vec3[];    // 巡逻路径点
  speed: number;         // 移动速度
  attackCooldown: number;
  isAlive: boolean;
}
```

### 5.3 迷宫地图数据

```typescript
interface MazeData {
  width: number;         // 网格宽度 (20)
  height: number;        // 网格高度 (20)
  cellSize: number;      // 单元格世界尺寸 (3)
  grid: number[][];      // 0=空地, 1=墙壁
  playerSpawn: Vec3;
  enemySpawns: Vec3[];   // 敌人出生点 (4个)
}
```

### 5.4 游戏状态

```typescript
type GameScreen = 'MENU' | 'PLAYING' | 'GAME_OVER';

interface GameState {
  screen: GameScreen;
  result: 'WIN' | 'LOSE' | null;
  player: PlayerState;
  enemies: EnemyState[];
  maze: MazeData;
}
```

## 6. 核心交互流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant M as 主菜单
    participant G as 游戏核心
    participant T as Three.js
    participant A as 音效系统

    U->>M: 打开网页
    M->>M: 显示标题 + 操作说明
    U->>M: 点击「开始游戏」
    M->>G: game.start()
    G->>T: 初始化场景/相机/光照
    G->>G: 生成迷宫地图
    G->>G: 生成 4 个敌人 + 放置出生点
    G->>U: Pointer Lock 锁定鼠标

    loop 游戏主循环
        U->>G: WASD 移动输入
        U->>G: 鼠标移动(视角)
        G->>G: 更新玩家位置/朝向
        G->>G: 碰撞检测(玩家 vs 墙壁)
        G->>G: 更新敌人 AI 状态
        G->>G: 敌人移动/寻路
        U->>G: 鼠标左键(射击)
        G->>G: Raycaster 射线检测
        alt 命中敌人
            G->>G: 敌人 HP -30
            G->>A: 播放命中音效
            G->>G: 敌人 HP ≤ 0 → 死亡
        end
        G->>G: 敌人攻击检测
        alt 玩家被命中
            G->>G: 玩家 HP -30
            G->>A: 播放受伤音效
            G->>G: 玩家 HP ≤ 0 → 游戏结束
        end
        G->>T: 渲染 3D 场景
        G->>T: 像素化后处理
        G->>U: 更新 HUD
    end

    G->>M: 显示结算界面
    M->>U: 胜利/失败 + 统计
    U->>M: 重新开始 / 返回菜单
```

## 7. 性能优化策略

| 策略 | 说明 |
|------|------|
| 低多边形模型 | 所有 3D 物体使用 BoxGeometry 等基础几何体 |
| 纹理图集 | 合并多个纹理到一张贴图 |
| 实例化渲染 | 相同墙壁使用 InstancedMesh 减少 draw call |
| LOD 裁剪 | 摄像机视锥外的物体不渲染 |
| 像素化渲染 | 低分辨率 RenderTarget 大幅降低 GPU 负担 |
| 敌人 AI | 视野检测间隔 0.2 秒，寻路间隔 0.5 秒 |
| 粒子池 | 对象池复用粒子，避免频繁创建销毁 |

## 8. 开发计划

| 阶段 | 内容 | 产出 |
|------|------|------|
| 1. 项目搭建 | Vite + TypeScript + Three.js 初始化，基础目录结构 | 可运行的空项目 |
| 2. 场景渲染 | 迷宫生成 + 3D 渲染 + 像素后处理 | 能看到像素风格迷宫场景 |
| 3. 玩家控制 | 第一人称移动 + 视角 + 跳跃 + 碰撞检测 | 在迷宫中自由移动 |
| 4. 武器系统 | 射击 + 换弹 + 弹药管理 + Raycaster 命中检测 | 可以开枪射击 |
| 5. 敌人系统 | 敌人模型 + AI 状态机 + 巡逻/追击/攻击 + 受伤/死亡 | 敌人有完整行为 |
| 6. HUD & UI | 血量条、弹药、击杀数、准星、主菜单、结算界面 | 完整游戏 UI |
| 7. 音效系统 | Web Audio API 合成全部音效 | 完整音频体验 |
| 8. 打磨优化 | 伤害反馈特效、平衡调整、Bug 修复、性能优化 | 可发布版本 |
