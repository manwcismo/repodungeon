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
    " MAX_CHESTS_PER_ROOM };",
  sandbox);
const {
  buildDungeon, parseRepoInput, formatSize, extOf, colorForPath,
  MAX_ROOMS, MAX_CHESTS, MAX_CHESTS_PER_ROOM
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

console.log("\nAll " + passed + " tests passed ✔");
