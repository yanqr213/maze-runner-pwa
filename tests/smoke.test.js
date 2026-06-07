const assert = require("assert");
const fs = require("fs");
const path = require("path");
const Game = require("../game.js");

const root = path.resolve(__dirname, "..");

function test(name, fn) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (error) {
    console.error(`not ok - ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

function makeStorage() {
  const data = new Map();
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    }
  };
}

test("maze generation creates connected mazes for every difficulty", () => {
  Object.keys(Game.DIFFICULTIES).forEach((difficulty, index) => {
    const maze = Game.generateMaze({ difficulty, seed: 1000 + index });
    assert.strictEqual(maze.width % 2, 1);
    assert.strictEqual(maze.height % 2, 1);
    assert.strictEqual(maze.grid[maze.start.y][maze.start.x], 0);
    assert.strictEqual(maze.grid[maze.goal.y][maze.goal.x], 0);
    assert.ok(Game.isConnected(maze), `${difficulty} maze should connect start to goal`);
  });
});

test("movement rejects walls and accepts open cells", () => {
  const maze = {
    width: 5,
    height: 5,
    seed: 1,
    difficulty: "easy",
    start: { x: 1, y: 1 },
    goal: { x: 3, y: 3 },
    grid: [
      [1, 1, 1, 1, 1],
      [1, 0, 0, 1, 1],
      [1, 1, 0, 1, 1],
      [1, 1, 0, 0, 1],
      [1, 1, 1, 1, 1]
    ]
  };
  const state = Game.createState({ maze });
  assert.strictEqual(Game.movePlayer(state, "left"), false);
  assert.deepStrictEqual(state.player, { x: 1, y: 1 });
  assert.strictEqual(Game.movePlayer(state, "right"), true);
  assert.deepStrictEqual(state.player, { x: 2, y: 1 });
  assert.strictEqual(state.steps, 1);
});

test("following a generated path wins the game", () => {
  const state = Game.createState({ difficulty: "easy", seed: 42 });
  const pathToGoal = Game.findPath(state.maze);
  assert.ok(pathToGoal.length > 0);
  pathToGoal.forEach((direction) => Game.movePlayer(state, direction));
  assert.strictEqual(state.won, true);
  assert.deepStrictEqual(state.player, state.maze.goal);
  assert.strictEqual(state.steps, pathToGoal.length);
});

test("save, restore, clear, and best score use storage keys", () => {
  const storage = makeStorage();
  const state = Game.createState({ difficulty: "normal", seed: 77 });
  Game.movePlayer(state, Game.findPath(state.maze)[0]);
  state.elapsedMs = 12345;

  Game.saveState(storage, state);
  assert.ok(storage.getItem(Game.keyForSave()));
  const restored = Game.loadState(storage);
  assert.deepStrictEqual(restored.player, state.player);
  assert.strictEqual(restored.steps, state.steps);
  assert.strictEqual(restored.elapsedMs, 12345);

  const best = Game.writeBest(storage, "normal", { elapsedMs: 12345, steps: 5, seed: 77 });
  assert.strictEqual(best.elapsedMs, 12345);
  const slower = Game.writeBest(storage, "normal", { elapsedMs: 99999, steps: 1, seed: 1 });
  assert.strictEqual(slower.elapsedMs, 12345);

  Game.clearState(storage);
  assert.strictEqual(Game.loadState(storage), null);
});

test("PWA hooks include manifest, service worker, and app registration", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");

  assert.strictEqual(manifest.display, "standalone");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
  assert.match(sw, /addEventListener\("install"/);
  assert.match(sw, /addEventListener\("activate"/);
  assert.match(sw, /addEventListener\("fetch"/);
  ["index.html", "styles.css", "game.js", "app.js", "manifest.webmanifest", "icons/icon.svg"].forEach((asset) => {
    assert.ok(sw.includes(asset), `service worker should cache ${asset}`);
  });
  assert.match(app, /serviceWorker\.register\("\.\/sw\.js"\)/);
});

if (process.exitCode) {
  process.exit(process.exitCode);
}
