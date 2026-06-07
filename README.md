# Maze Runner PWA

一个零构建、零依赖、可离线运行的迷宫小游戏。打开页面就是游戏本体：随机迷宫、键盘与触控移动、计时、步数、难度、最佳成绩、本地保存和 PWA 离线缓存都已经内置。

## 特性

- 零构建：浏览器直接加载 `index.html`、`styles.css`、`game.js`、`app.js`。
- 零依赖：不需要安装运行时依赖，不需要打包工具。
- 随机迷宫：使用深度优先回溯生成迷宫，每局带 seed。
- 三档难度：Easy、Normal、Hard 对应不同迷宫尺寸。
- 可测试逻辑：迷宫生成、移动、胜利、存档等规则集中在 `game.js`。
- 多端操作：支持方向键、WASD、触控滑动和屏幕方向按钮。
- 本地数据：使用 `localStorage` 保存当前局与各难度最佳成绩。
- PWA 离线：`manifest.webmanifest` 和 `sw.js` 支持安装与离线缓存。
- 开源工程：包含 README、LICENSE、CHANGELOG、CONTRIBUTING、CI、测试和 Git 属性配置。

## 快速开始

直接打开 `index.html` 即可游玩。为了验证 PWA service worker，建议使用本地 HTTP 服务：

```bash
npm run serve
```

然后打开终端输出的地址，默认是：

```text
http://localhost:4173
```

## 操作方式

- 键盘：方向键或 WASD。
- 触控：在迷宫区域滑动。
- 按钮：使用底部方向按钮移动。
- New：按当前难度开始新迷宫。
- Save：保存当前局。
- Resume：恢复已保存局。

到达右下角出口即通关。系统会记录用时和步数；如果成绩优于当前难度的本地最佳成绩，会自动更新。

## 项目结构

```text
.
├── index.html
├── styles.css
├── app.js
├── game.js
├── manifest.webmanifest
├── sw.js
├── icons/
│   └── icon.svg
├── scripts/
│   └── server.js
├── tests/
│   └── smoke.test.js
├── package.json
├── README.md
├── LICENSE
├── CHANGELOG.md
├── CONTRIBUTING.md
├── .gitignore
├── .gitattributes
└── .github/
    └── workflows/
        └── ci.yml
```

## 测试

运行：

```bash
npm test
```

测试覆盖：

- 迷宫生成后的起点到终点连通性。
- 玩家移动，包括撞墙失败与开放路径成功。
- 按生成路径移动后的胜利判定。
- 本地存档、恢复、清除和最佳成绩。
- PWA hooks，包括 manifest、service worker 生命周期与 app 注册逻辑。

## PWA 与离线

`manifest.webmanifest` 提供安装信息、主题色和图标。`sw.js` 在安装阶段缓存核心资产，并在 fetch 阶段优先返回缓存内容。首次通过 HTTP 访问并注册成功后，游戏可在离线状态继续打开。

## 开发约定

- 保持零构建和零依赖。
- 新规则优先写入 `game.js`，让 Node 测试可以覆盖。
- UI 交互写入 `app.js`。
- 用户可见变化需要更新 `CHANGELOG.md`。
- 提交前运行 `npm test`。

## 许可证

本项目使用 MIT License。详见 `LICENSE`。

---

## English

Maze Runner PWA is a zero-build, dependency-free offline maze game. The first screen is the playable game: random mazes, keyboard and touch movement, timer, step counter, difficulty selection, best records, local saves, and PWA offline caching are included.

### Features

- Zero build: open `index.html` or serve the folder over HTTP.
- No runtime dependencies.
- Random maze generation with deterministic seeds.
- Easy, Normal, and Hard difficulty levels.
- Testable game logic in `game.js`.
- Arrow keys, WASD, swipe gestures, and on-screen controls.
- Local save/resume and per-difficulty best records via `localStorage`.
- Installable PWA with offline service worker.
- Open-source project metadata, CI, tests, and contribution docs.

### Run Locally

For basic play, open `index.html`. For service worker and offline validation, run:

```bash
npm run serve
```

Then open:

```text
http://localhost:4173
```

### Test

```bash
npm test
```

The smoke test covers maze connectivity, movement, victory, save data, best scores, manifest hooks, service worker lifecycle hooks, cached assets, and app service worker registration.

### License

MIT License. See `LICENSE`.
