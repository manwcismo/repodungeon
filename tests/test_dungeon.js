"use strict";
/**
 * RepoDungeon tests — zero dependencies, plain Node.
 * Run:  node tests/test_dungeon.js
 *
 * The pure dungeon-generation logic lives inside docs/index.html
 * between the CORE START / CORE END markers (so the page stays a
 * single self-contained file). These tests extract that block and
 * exercise it with mock git/trees data.
 */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const htmlPath = path.join(__dirname, "..", "docs", "index.html");
const html = fs.readFileSync(htmlPath, "utf8");

// 1. The whole inline script must at least parse.
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "index.html should contain an inline <script>");
new vm.Script(scriptMatch[1], { filename: "index.html:inline-script" });

// 2. Extract and load the pure core.
const coreMatch = html.match(
  /CORE START[\s\S]*?\*\/([\s\S]*?)\/\* =+\s*\n\s*CORE END/);
assert.ok(coreMatch, "CORE START/END markers not found in index.html");
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  coreMatch[1] +
    "\n;this.__api = { buildDungeon, parseRepoInput, formatSize," +
    " extOf, colorForPath, hashString, MAX_ROOMS, MAX_CHESTS," +
    " MAX_CHESTS_PER_ROOM, createGameState, collectChest, hitMonster," +
    " healPlayer, enterPortal, portalIsOpen, gameProgress, requiredChests," +
    " elapsedMs, formatDuration, winShareText, pickRandomRepo, PRESET_REPOS };",
  sandbox);
const {
  buildDungeon, parseRepoInput, formatSize, extOf, colorForPath,
  MAX_ROOMS, MAX_CHESTS, MAX_CHESTS_PER_ROOM,
  createGameState, collectChest, hitMonster, healPlayer, enterPortal,
  portalIsOpen, gameProgress, requiredChests, elapsedMs, formatDuration,
  winShareText, pickRandomRepo, PRESET_REPOS
} = sandbox.__api;

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log("  ok - " + name);
}

function mockTree() {
  return [
    { path: "src", type: "tree" },
    { path: "src/utils", type: "tree" },
    { path: "docs", type: "tree" },
    { path: "empty-dir", type: "tree" },
    { path: "README.md", type: "blob", size: 4210 },
    { path: "LICENSE", type: "blob", size: 1067 },
    { path: "src/main.js", type: "blob", size: 3820 },
    { path: "src/app.ts", type: "blob", size: 6100 },
    { path: "src/utils/rng.js", type: "blob", size: 900 },
    { path: "src/utils/save.json", type: "blob", size: 640 },
    { path: "docs/guide.md", type: "blob", size: 5600 }
  ];
}

console.log("RepoDungeon core tests");

check("room/chest counts match the mock tree (root + folders, all files)", () => {
  const d = buildDungeon(mockTree(), { seedString: "demo/repo", rootName: "repo" });
  assert.strictEqual(d.rooms.length, 5);        // root + 4 folders
  assert.strictEqual(d.chests.length, 7);       // 7 blobs
  assert.strictEqual(d.totalFolders, 4);
  assert.strictEqual(d.totalFiles, 7);
  assert.strictEqual(d.renderTruncated, false);
  assert.strictEqual(d.corridors.length, 4);    // one per folder room
});

check("chests land in their parent folder's room", () => {
  const d = buildDungeon(mockTree(), { seedString: "demo/repo" });
  const byPath = Object.fromEntries(d.chests.map((c) => [c.path, c]));
  assert.strictEqual(byPath["README.md"].roomPath, "");
  assert.strictEqual(byPath["src/main.js"].roomPath, "src");
  assert.strictEqual(byPath["src/utils/rng.js"].roomPath, "src/utils");
  // And geometrically inside that room.
  const roomByPath = Object.fromEntries(d.rooms.map((r) => [r.path, r]));
  for (const chest of d.chests) {
    const room = roomByPath[chest.roomPath];
    assert.ok(chest.x >= room.x && chest.x + chest.w <= room.x + room.w,
      chest.path + " horizontally inside its room");
    assert.ok(chest.y >= room.y && chest.y + chest.h <= room.y + room.h,
      chest.path + " vertically inside its room");
  }
});

check("layout is deterministic for the same seed", () => {
  const a = buildDungeon(mockTree(), { seedString: "manwcismo/langbridge" });
  const b = buildDungeon(mockTree(), { seedString: "manwcismo/langbridge" });
  assert.deepStrictEqual(
    a.rooms.map((r) => [r.path, r.x, r.y, r.w, r.h]),
    b.rooms.map((r) => [r.path, r.x, r.y, r.w, r.h]));
  assert.deepStrictEqual(
    a.chests.map((c) => [c.path, c.x, c.y]),
    b.chests.map((c) => [c.path, c.x, c.y]));
  assert.strictEqual(a.seed, b.seed);
});

check("input order does not change the layout", () => {
  const tree = mockTree();
  const shuffled = tree.slice().reverse();
  const a = buildDungeon(tree, { seedString: "x/y" });
  const b = buildDungeon(shuffled, { seedString: "x/y" });
  assert.deepStrictEqual(
    a.rooms.map((r) => [r.path, r.x, r.y]),
    b.rooms.map((r) => [r.path, r.x, r.y]));
});

check("rooms never overlap (even with many folders)", () => {
  const tree = [];
  for (let i = 0; i < 60; i++) {
    tree.push({ path: "dir" + i, type: "tree" });
    for (let j = 0; j < (i % 9) + 1; j++) {
      tree.push({ path: "dir" + i + "/f" + j + ".js", type: "blob", size: 100 * j });
    }
  }
  const d = buildDungeon(tree, { seedString: "big/repo" });
  for (let i = 0; i < d.rooms.length; i++) {
    for (let j = i + 1; j < d.rooms.length; j++) {
      const a = d.rooms[i], b = d.rooms[j];
      const overlap =
        a.x < b.x + b.w && b.x < a.x + a.w &&
        a.y < b.y + b.h && b.y < a.y + a.h;
      assert.ok(!overlap, "rooms " + a.path + " and " + b.path + " overlap");
    }
  }
});

check("huge repos are capped and flagged as render-truncated", () => {
  const tree = [];
  for (let i = 0; i < MAX_ROOMS + 80; i++) {
    tree.push({ path: "d" + i, type: "tree" });
  }
  for (let i = 0; i < MAX_CHESTS + 300; i++) {
    tree.push({ path: "d0/file" + i + ".txt", type: "blob", size: 10 });
  }
  const d = buildDungeon(tree, { seedString: "huge/repo" });
  assert.ok(d.rooms.length <= MAX_ROOMS, "rooms capped");
  assert.ok(d.chests.length <= MAX_CHESTS, "chests capped");
  assert.strictEqual(d.renderTruncated, true);
  assert.ok(d.overflowFiles > 0, "per-room overflow counted");
  const perRoom = {};
  for (const c of d.chests) perRoom[c.roomPath] = (perRoom[c.roomPath] || 0) + 1;
  for (const n of Object.values(perRoom)) {
    assert.ok(n <= MAX_CHESTS_PER_ROOM, "per-room chest cap respected");
  }
});

check("files whose folder was capped fall back to the root room", () => {
  const tree = [];
  for (let i = 0; i < MAX_ROOMS + 5; i++) tree.push({ path: "d" + i, type: "tree" });
  tree.push({ path: "d999/lost.js", type: "blob", size: 1 });
  const d = buildDungeon(tree, { seedString: "cap/repo" });
  const lost = d.chests.find((c) => c.path === "d999/lost.js");
  assert.ok(lost, "orphan file still rendered");
  assert.strictEqual(lost.roomPath, "");
  assert.strictEqual(d.orphanFiles, 1);
});

check("empty / junk input still yields a lone root room", () => {
  for (const input of [[], null, undefined, [{ nope: true }]]) {
    const d = buildDungeon(input, { seedString: "empty/repo" });
    assert.strictEqual(d.rooms.length, 1);
    assert.strictEqual(d.chests.length, 0);
    assert.ok(d.width > 0 && d.height > 0);
  }
});

check("parseRepoInput accepts owner/repo and GitHub URLs, rejects junk", () => {
  // Field-by-field: the core runs in a vm context, so its objects
  // have a different prototype and deepStrictEqual would misfire.
  const parsed = parseRepoInput("manwcismo/langbridge");
  assert.strictEqual(parsed.owner, "manwcismo");
  assert.strictEqual(parsed.repo, "langbridge");
  assert.strictEqual(parsed.full, "manwcismo/langbridge");
  assert.strictEqual(
    parseRepoInput(" https://github.com/manwcismo/langbridge ").full,
    "manwcismo/langbridge");
  assert.strictEqual(
    parseRepoInput("github.com/manwcismo/langbridge.git").full,
    "manwcismo/langbridge");
  assert.strictEqual(parseRepoInput(""), null);
  assert.strictEqual(parseRepoInput("justone"), null);
  assert.strictEqual(parseRepoInput("a/b/c"), null);
  assert.strictEqual(parseRepoInput("bad owner/repo"), null);
  assert.strictEqual(parseRepoInput(null), null);
});

check("extension colours + size formatting", () => {
  assert.strictEqual(extOf("src/Main.JS"), "js");
  assert.strictEqual(extOf("LICENSE"), "");
  assert.strictEqual(extOf(".gitignore"), "");
  assert.notStrictEqual(colorForPath("a.js"), colorForPath("a.py"));
  assert.strictEqual(formatSize(512), "512 B");
  assert.strictEqual(formatSize(2048), "2.0 KB");
  assert.strictEqual(formatSize(5 * 1024 * 1024), "5.0 MB");
  assert.strictEqual(formatSize(null), "—");
});

check("index.html wires the required features", () => {
  for (const needle of [
    "api.github.com/repos/",
    "git/trees/",
    "recursive=1",
    "manwcismo/langbridge",
    "?repo=",
    "rate limit",
    "truncated",
    "stargazers_count",
    "forks_count",
    "mockTree",
    "dpad"
  ]) {
    assert.ok(html.includes(needle), "index.html should mention: " + needle);
  }
});


check("monsters scale with open issues and are capped", () => {
  const none = buildDungeon(mockTree(), { seedString: "a/b", openIssues: 0 });
  assert.strictEqual(none.monsters.length, 0);
  const some = buildDungeon(mockTree(), { seedString: "a/b", openIssues: 128 });
  assert.strictEqual(some.monsters.length, 6);   // ceil(sqrt(128)/2)
  const huge = buildDungeon(mockTree(), { seedString: "a/b", openIssues: 999999 });
  assert.strictEqual(huge.monsters.length, 24);  // cap
  // Deterministic placement.
  const again = buildDungeon(mockTree(), { seedString: "a/b", openIssues: 128 });
  assert.deepStrictEqual(
    some.monsters.map((m) => [m.x, m.y]),
    again.monsters.map((m) => [m.x, m.y]));
});

check("portal sits in the room farthest from root", () => {
  const d = buildDungeon(mockTree(), { seedString: "a/b" });
  assert.ok(d.portal, "portal exists");
  const root = d.rooms[0];
  const dists = d.rooms.map((r) => Math.hypot(r.cx - root.cx, r.cy - root.cy));
  const farthest = d.rooms[dists.indexOf(Math.max(...dists))];
  assert.strictEqual(d.portal.roomPath, farthest.path);
});

check("collecting chests opens the portal at 60% and wins", () => {
  const d = buildDungeon(mockTree(), { seedString: "a/b" });  // 7 chests
  const g = createGameState(d, { now: 1000 });
  assert.strictEqual(g.totalChests, 7);
  assert.strictEqual(g.required, 5);               // ceil(7 * 0.6)
  assert.strictEqual(portalIsOpen(g), false);
  assert.strictEqual(enterPortal(g, 2000).won, false);
  for (let i = 0; i < 4; i++) {
    const r = collectChest(g, d.chests[i].id);
    assert.strictEqual(r.opened, true);
    assert.strictEqual(r.portalJustOpened, false);
  }
  // Re-opening the same chest does not double count.
  assert.strictEqual(collectChest(g, d.chests[0].id).already, true);
  assert.strictEqual(g.openedCount, 4);
  const fifth = collectChest(g, d.chests[4].id);
  assert.strictEqual(fifth.portalJustOpened, true);
  assert.strictEqual(portalIsOpen(g), true);
  assert.strictEqual(gameProgress(g).ratio, 1);
  const win = enterPortal(g, 61000);
  assert.strictEqual(win.won, true);
  assert.strictEqual(elapsedMs(g), 60000);
  assert.strictEqual(formatDuration(60000), "1:00");
  assert.strictEqual(enterPortal(g, 62000).already, true);
});

check("requiredChests edge cases", () => {
  assert.strictEqual(requiredChests(0), 0);
  assert.strictEqual(requiredChests(1), 1);
  assert.strictEqual(requiredChests(10, 0.6), 6);
  assert.strictEqual(requiredChests(10, 1), 10);
  assert.strictEqual(requiredChests(10, 5), 6);   // invalid ratio -> default
});

check("monster hits damage with cooldown, death stops play", () => {
  const d = buildDungeon(mockTree(), { seedString: "a/b" });
  const g = createGameState(d, { now: 0 });
  assert.strictEqual(hitMonster(g, 1000).hurt, true);
  assert.strictEqual(g.hp, 4);
  assert.strictEqual(hitMonster(g, 1500).hurt, false);  // cooldown
  assert.strictEqual(g.hp, 4);
  assert.strictEqual(healPlayer(g, 1), 5);
  for (let i = 0; i < 5; i++) hitMonster(g, 10000 + i * 2000);
  assert.strictEqual(g.hp, 0);
  assert.strictEqual(g.dead, true);
  assert.strictEqual(collectChest(g, 0).opened, false);
  assert.strictEqual(enterPortal(g, 99999).won, false);
});

check("win share text carries repo, chests, time and link", () => {
  const d = buildDungeon(mockTree(), { seedString: "a/b" });
  const g = createGameState(d, { now: 0 });
  for (let i = 0; i < g.required; i++) collectChest(g, i);
  enterPortal(g, 125000);
  const text = winShareText(g, "torvalds/linux", 180000);
  assert.ok(text.includes("torvalds/linux"));
  assert.ok(text.includes("180000"));
  assert.ok(text.includes("2:05"));
  assert.ok(text.includes("manwcismo.github.io/repodungeon/?repo=torvalds%2Flinux"));
});

check("presets include famous repos; random pick avoids current", () => {
  for (const r of ["torvalds/linux", "facebook/react", "microsoft/vscode"]) {
    assert.ok(PRESET_REPOS.includes(r), r + " preset");
  }
  assert.strictEqual(pickRandomRepo(() => 0, PRESET_REPOS[0]), PRESET_REPOS[1]);
  assert.ok(PRESET_REPOS.includes(pickRandomRepo(() => 0.999, null)));
});

check("index.html wires the v2 game features", () => {
  for (const needle of [
    "open_issues_count", "data-preset", "torvalds/linux", "facebook/react",
    "microsoft/vscode", "randomBtn", "joystick", "fogBtn", "soundBtn",
    "winOverlay", "winShareBtn", "progressFill", "loadbar", "AudioContext",
    "lin50502400@muse.ai", "drawMonster", "drawPortal", "drawFog"
  ]) {
    assert.ok(html.includes(needle), "index.html should mention: " + needle);
  }
});

check("parseRepoInput handles URL sub-paths and SSH, rejects bad owners", () => {
  assert.strictEqual(
    parseRepoInput("https://github.com/manwcismo/langbridge/tree/main/src").full,
    "manwcismo/langbridge");
  assert.strictEqual(
    parseRepoInput("git@github.com:manwcismo/langbridge.git").full,
    "manwcismo/langbridge");
  assert.strictEqual(parseRepoInput("-bad/repo"), null);
  assert.strictEqual(parseRepoInput("bad-/repo"), null);
  assert.strictEqual(parseRepoInput("owner/.."), null);
  assert.strictEqual(parseRepoInput("a/b/c"), null);  // plain input stays strict
});

check("duplicate tree rows do not create twin rooms/chests", () => {
  const tree = mockTree().concat(mockTree());
  const d = buildDungeon(tree, { seedString: "dup/repo" });
  assert.strictEqual(d.rooms.length, 5);
  assert.strictEqual(d.chests.length, 7);
  assert.strictEqual(d.totalFiles, 7);
});

check("core guards reject junk numbers instead of corrupting state", () => {
  const d = buildDungeon(mockTree(), { seedString: "a/b", openIssues: NaN });
  assert.strictEqual(d.monsters.length, 0);
  assert.strictEqual(d.openIssues, 0);
  const g = createGameState(d, { now: 0 });
  assert.strictEqual(collectChest(g, 999).opened, false);
  assert.strictEqual(collectChest(g, -1).opened, false);
  assert.strictEqual(collectChest(g, 1.5).opened, false);
  assert.strictEqual(g.openedCount, 0);
  assert.strictEqual(hitMonster(g, NaN).hurt, false);
  assert.strictEqual(g.hp, 5);
  assert.strictEqual(healPlayer(g, -3), 5);
  assert.strictEqual(formatDuration(NaN), "0:00");
  assert.ok(PRESET_REPOS.includes(pickRandomRepo(() => -0.5, null)));
});

check("index.html guards load races, stuck keys and click-to-open", () => {
  for (const needle of ["loadSeq", 'addEventListener("blur"',
                        "Clicking only inspects", "open issues/PRs"]) {
    assert.ok(html.includes(needle), "index.html should mention: " + needle);
  }
  assert.ok(!html.includes("if (!best.opened) openChest"),
    "clicking a chest must not open it from across the map");
});

console.log("\nAll " + passed + " tests passed ✔");
