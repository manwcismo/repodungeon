# RepoDungeon · 仓库地牢

Turn any public GitHub repository into a pixel-art dungeon you can walk
around in: **folders are rooms, files are treasure chests.**

把任意公开 GitHub 仓库变成一座可以走来走去的像素地牢：
**文件夹是房间，文件是宝箱。**

**🎮 Play now / 立即试玩：<https://manwcismo.github.io/repodungeon/>**

- 文件夹是房间，文件是宝箱，open issue 是怪物
- 开满 60% 宝箱开启传送门通关；小地图、战争迷雾、音效、手机摇杆
- 不用安装，打开网页输入任意公开仓库即可玩

Zero dependencies, pure front-end — one HTML file, Canvas rendering,
data from the public GitHub API. 零依赖纯前端，一个 HTML 文件，
Canvas 渲染，数据来自 GitHub 公开 API。

![RepoDungeon gameplay](docs/demo.png)

> Screenshot: HUD with HP / timer / chest progress, fog of war,
> issue monsters, exit portal and minimap.
> 截图：生命/计时/开箱进度 HUD、战争迷雾、issue 怪物、出口传送门与小地图。

## How to play · 玩法

1. Enter `owner/repo`, tap a famous preset (torvalds/linux,
   facebook/react, microsoft/vscode), or roll a random repo.
   输入仓库、点著名预设，或随机抽一个仓库。
2. Walk with `WASD` / arrow keys (virtual joystick on mobile).
   Walking over a chest opens it — collect **60% of all chests**
   to unlock the exit portal in the farthest room.
   WASD/方向键移动（手机虚拟摇杆），走近宝箱自动开箱，
   集齐 **60% 宝箱**开启最远房间里的出口传送门。
3. 👹 Monsters are generated from the repo's **open issues**
   (more issues, more monsters, capped at 24). Touching one
   costs 1 HP (you have 5) with knockback and brief invulnerability.
   怪物由仓库 **open issues** 生成（越多怪越多，上限24只），
   碰到扣1点生命（共5点）并击退。
4. Step into the portal to clear the dungeon: the results screen
   shows time, chests opened, remaining HP and the repo's stars,
   with one-click copy of a share message.
   进入传送门通关结算：用时、开箱数、剩余生命、仓库 star，
   通关文案一键复制分享。
5. Fog of war and synthesized sound effects (WebAudio, no assets)
   can be toggled; settings are remembered.
   战争迷雾与合成音效（WebAudio，无外部资源）可开关并记住设置。

## Features · 功能

- 🏰 Enter `owner/repo` (or paste a GitHub repo URL — sub-paths like
  `/tree/main/...` and SSH clone URLs `git@github.com:owner/repo.git`
  work too) and the directory tree becomes a dungeon map.
  输入 `owner/repo`（或粘贴 GitHub 仓库链接，带 `/tree/main/...`
  子路径、SSH 克隆地址也可以），目录树立刻变成地牢地图。
- 📁 Folder = room, 📦 file = chest, coloured by file extension.
  文件夹=房间，文件=宝箱，按扩展名着色。
- 🖱 Click a chest to inspect the file's name, size and path, with a
  link back to GitHub (clicking only inspects — walk over a chest to
  open it). 点击宝箱查看名称 / 大小 / 路径，并可跳转 GitHub
  （点击只查看，走近才开箱）。
- ⭐🍴 Star and fork counts shown for the loaded repo.
  显示仓库的 star / fork 数。
- 🕹 Move the little adventurer with `WASD` / arrow keys (simplified
  wall collision; corridors connect parent/child folders). Virtual
  joystick on mobile, animated facing/walking, chest-opening
  animation with particles. `WASD`/方向键移动小人（简化碰撞，
  走廊连接父子文件夹）；移动端虚拟摇杆，角色朝向/走路动画，
  开箱动画带粒子。
- 🔗 Shareable links: `?repo=owner/repo` auto-loads that dungeon.
  分享链接带 `?repo=owner/repo` 参数，打开自动加载。
- 🎮 Famous-repo presets (torvalds/linux, facebook/react,
  microsoft/vscode, manwcismo/langbridge), a random-repo button
  (draws from a small built-in list), and an offline mock demo mode
  that works with no network at all.
  著名仓库预设、随机仓库按钮（从内置小名单抽）和离线 mock
  演示模式，没网络也能玩。
- 🌫 Fog of war with lantern glow, minimap (player / opened chests /
  monsters / portal), loading progress bar, toast notifications.
  战争迷雾+提灯光晕、小地图（玩家/已开宝箱/怪物/传送门）、
  加载进度条与浮动提示。
- 🧭 Deterministic layout: the same repo always generates the same
  dungeon (seeded RNG), rooms never overlap, plus a minimap for
  large maps. 布局确定性生成（种子随机），同仓库每次地图相同，
  房间不重叠，大地图带小地图。
- ⚠ Friendly messages for API errors / rate limits, and a notice
  when GitHub truncates a huge repo's tree.
  API 失败 / 限流有友好提示；大仓库目录树被截断时也会提示。

## Usage · 用法

### Online (GitHub Pages) · 在线

Live at **<https://manwcismo.github.io/repodungeon/>** — or jump
straight into a repo dungeon:

```
https://manwcismo.github.io/repodungeon/?repo=torvalds/linux
```

在线演示已上线（见上），也可以用 `?repo=` 链接直达某个仓库地牢。
自行部署：把 `docs/` 目录用 GitHub Pages 发布
（Settings → Pages → Deploy from a branch → `main` / `/docs`）。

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

The tests extract the pure core from `docs/index.html` and verify it
against mock tree data: room/chest counts, deterministic layout,
non-overlapping rooms, render caps, monster scaling from open
issues, portal placement, chest collection / win判定, damage
cooldown and death, share text, and preset/random repo picking.

测试会从 `docs/index.html` 抽出纯逻辑核心，用 mock 目录树验证
房间/宝箱、布局确定性、渲染上限、怪物随 issues 生成、传送门位置、
开箱收集与通关判定、受伤冷却与死亡、分享文案、预设/随机仓库。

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
- Monster count comes from the API's `open_issues_count`, which
  counts open pull requests as well as issues.
  怪物数来自 API 的 `open_issues_count`，它把 open PR 也算进去。
- An empty repo (no files) has no chests and its portal starts open.
  空仓库没有宝箱，传送门一开始就是开启的。

## Project layout · 文件结构

```
repodungeon/
├── README.md
├── LICENSE
├── docs/
│   ├── index.html    # the whole app (GitHub Pages root)
│   ├── demo.png      # gameplay screenshot
│   └── .nojekyll
├── promo/
│   └── muse-avatar.jpg  # project contact avatar
└── tests/
    └── test_dungeon.js
```

## Contact · 联系

Project contact 项目联系邮箱：
[lin50502400@muse.ai](mailto:lin50502400@muse.ai)

## License · 许可证

MIT © manwcismo — see [LICENSE](LICENSE).
