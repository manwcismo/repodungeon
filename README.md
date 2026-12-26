# RepoDungeon · 仓库地牢

Turn any public GitHub repository into a pixel-art dungeon you can walk
around in: **folders are rooms, files are treasure chests.**

把任意公开 GitHub 仓库变成一座可以走来走去的像素地牢：
**文件夹是房间，文件是宝箱。**

Zero dependencies, pure front-end — one HTML file, Canvas rendering,
data from the public GitHub API. 零依赖纯前端，一个 HTML 文件，
Canvas 渲染，数据来自 GitHub 公开 API。

## Features · 功能

- 🏰 Enter `owner/repo` (or paste a GitHub repo URL) and the directory
  tree becomes a dungeon map.
  输入 `owner/repo`（或粘贴 GitHub 仓库链接），目录树立刻变成地牢地图。
- 📁 Folder = room, 📦 file = chest, coloured by file extension.
  文件夹=房间，文件=宝箱，按扩展名着色。
- 🖱 Click a chest to see the file's name, size and path, with a link
  back to GitHub. 点击宝箱查看名称 / 大小 / 路径，并可跳转 GitHub。
- ⭐🍴 Star and fork counts shown for the loaded repo.
  显示仓库的 star / fork 数。
- 🕹 Move the little adventurer with `WASD` / arrow keys (simplified
  wall collision; corridors connect parent/child folders). Touch
  D-pad on mobile. `WASD`/方向键移动小人（简化碰撞，走廊连接父子
  文件夹）；移动端有触摸方向按钮。
- 🔗 Shareable links: `?repo=owner/repo` auto-loads that dungeon.
  分享链接带 `?repo=owner/repo` 参数，打开自动加载。
- 🎮 Built-in example button (`manwcismo/langbridge`) and an offline
  mock demo mode that works with no network at all.
  内置示例按钮（`manwcismo/langbridge`）和离线 mock 演示模式，
  没网络也能玩。
- 🧭 Deterministic layout: the same repo always generates the same
  dungeon (seeded RNG), rooms never overlap, plus a minimap for
  large maps. 布局确定性生成（种子随机），同仓库每次地图相同，
  房间不重叠，大地图带小地图。
- ⚠ Friendly messages for API errors / rate limits, and a notice
  when GitHub truncates a huge repo's tree.
  API 失败 / 限流有友好提示；大仓库目录树被截断时也会提示。

## Usage · 用法

### Online (GitHub Pages) · 在线

Publish the `docs/` folder with GitHub Pages
(Settings → Pages → Deploy from a branch → `main` / `/docs`),
then open the page and type a repo, e.g.:

```
https://<your-name>.github.io/repodungeon/?repo=manwcismo/langbridge
```

把 `docs/` 目录用 GitHub Pages 发布（Settings → Pages →
Deploy from a branch → `main` / `/docs`），打开页面输入仓库即可，
也可以直接用上面的 `?repo=` 链接分享。

### Local · 本地

No build step. Either open `docs/index.html` directly in a browser,
or serve the folder:

```bash
cd repodungeon
python3 -m http.server 8000
# then visit http://localhost:8000/docs/
```

无需构建。直接用浏览器打开 `docs/index.html`，或用上面的命令起个
本地服务。离线演示模式不需要网络；探索真实仓库需要能访问
`api.github.com`。

### Tests · 测试

```bash
node tests/test_dungeon.js
```

The tests extract the pure dungeon-generation core from
`docs/index.html` and verify it against mock tree data: room/chest
counts, chest-to-room assignment, deterministic layout, non-overlapping
rooms, and the render caps for huge repos.

测试会从 `docs/index.html` 抽出纯地牢生成逻辑，用 mock 目录树验证
房间/宝箱数量、宝箱归属、布局确定性、房间不重叠和大仓库渲染上限。

## How it works · 原理

1. `GET https://api.github.com/repos/{owner}/{repo}` — repo info,
   stars, forks, default branch.
2. `GET https://api.github.com/repos/{owner}/{repo}/git/trees/{branch}?recursive=1`
   — the full directory tree.
3. The tree is laid out on a grid (one room per folder, chests in a
   grid inside each room, corridors to parent folders) and drawn on
   a `<canvas>` in a dark pixel style.

先调仓库信息接口拿 star/fork 和默认分支，再递归拉目录树，
然后按网格排房间、房间内排宝箱、父子文件夹连走廊，
最后用 Canvas 画成深色像素风。

## Limitations · 限制

- **Public repos only.** The unauthenticated GitHub API cannot see
  private repositories. 只支持公开仓库（未登录 API 看不到私有仓库）。
- **Rate limit:** unauthenticated GitHub API allows 60 requests/hour
  per IP; each dungeon costs 2 requests. Hitting the limit shows a
  friendly message with the reset time — the offline demo always works.
  未登录限流 60 次/小时/IP，每座地牢用 2 次；限流时有友好提示，
  离线演示不受影响。
- **Huge repos:** GitHub may truncate the recursive tree
  (`truncated: true`); the page says so and renders what it got.
  Rendering is additionally capped at 120 rooms / 500 chests
  (72 per room) to stay smooth, with a notice when caps kick in.
  超大仓库的目录树可能被 GitHub 截断，页面会提示并渲染已有部分；
  另外渲染上限为 120 房间 / 500 宝箱（每房间 72 个），超限会提示。
- File links point at `blob/HEAD/...`, i.e. the default branch.
  文件链接指向默认分支（`blob/HEAD/...`）。
- Collision is intentionally simplified: you can walk inside rooms
  and along corridors, not through walls. 碰撞是简化版：
  只能在房间和走廊里走，不能穿墙。
- Submodules and symlinks appear as ordinary chests (or not at all,
  depending on the API response). 子模块/符号链接按普通宝箱处理。

## Project layout · 文件结构

```
repodungeon/
├── README.md
├── LICENSE
├── docs/
│   ├── index.html    # the whole app (GitHub Pages root)
│   └── .nojekyll
└── tests/
    └── test_dungeon.js
```

## License · 许可证

MIT © manwcismo — see [LICENSE](LICENSE).
