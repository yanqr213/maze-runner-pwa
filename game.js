(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MazeRunnerGame = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DIFFICULTIES = {
    easy: { label: "Easy", width: 11, height: 11 },
    normal: { label: "Normal", width: 17, height: 17 },
    hard: { label: "Hard", width: 25, height: 25 }
  };

  var DIRECTIONS = {
    ArrowUp: { dx: 0, dy: -1, name: "up" },
    KeyW: { dx: 0, dy: -1, name: "up" },
    up: { dx: 0, dy: -1, name: "up" },
    ArrowRight: { dx: 1, dy: 0, name: "right" },
    KeyD: { dx: 1, dy: 0, name: "right" },
    right: { dx: 1, dy: 0, name: "right" },
    ArrowDown: { dx: 0, dy: 1, name: "down" },
    KeyS: { dx: 0, dy: 1, name: "down" },
    down: { dx: 0, dy: 1, name: "down" },
    ArrowLeft: { dx: -1, dy: 0, name: "left" },
    KeyA: { dx: -1, dy: 0, name: "left" },
    left: { dx: -1, dy: 0, name: "left" }
  };

  function mulberry32(seed) {
    var value = seed >>> 0;
    return function () {
      value += 0x6D2B79F5;
      var t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randomSeed() {
    return Math.floor(Math.random() * 0xFFFFFFFF);
  }

  function normalizeSize(size) {
    var n = Math.max(5, Number(size) || 11);
    n = Math.floor(n);
    return n % 2 === 0 ? n + 1 : n;
  }

  function makeGrid(width, height, fill) {
    var grid = [];
    for (var y = 0; y < height; y += 1) {
      var row = [];
      for (var x = 0; x < width; x += 1) {
        row.push(fill);
      }
      grid.push(row);
    }
    return grid;
  }

  function shuffle(items, rng) {
    var copy = items.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(rng() * (i + 1));
      var temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  }

  function generateMaze(options) {
    var opts = options || {};
    var difficulty = DIFFICULTIES[opts.difficulty] ? opts.difficulty : "normal";
    var preset = DIFFICULTIES[difficulty];
    var width = normalizeSize(opts.width || preset.width);
    var height = normalizeSize(opts.height || preset.height);
    var seed = typeof opts.seed === "number" ? opts.seed : randomSeed();
    var rng = mulberry32(seed);
    var grid = makeGrid(width, height, 1);
    var stack = [{ x: 1, y: 1 }];
    grid[1][1] = 0;

    while (stack.length > 0) {
      var current = stack[stack.length - 1];
      var neighbors = [];
      var candidates = [
        { x: current.x, y: current.y - 2, wallX: current.x, wallY: current.y - 1 },
        { x: current.x + 2, y: current.y, wallX: current.x + 1, wallY: current.y },
        { x: current.x, y: current.y + 2, wallX: current.x, wallY: current.y + 1 },
        { x: current.x - 2, y: current.y, wallX: current.x - 1, wallY: current.y }
      ];

      shuffle(candidates, rng).forEach(function (candidate) {
        if (
          candidate.x > 0 &&
          candidate.y > 0 &&
          candidate.x < width - 1 &&
          candidate.y < height - 1 &&
          grid[candidate.y][candidate.x] === 1
        ) {
          neighbors.push(candidate);
        }
      });

      if (neighbors.length === 0) {
        stack.pop();
      } else {
        var next = neighbors[0];
        grid[next.wallY][next.wallX] = 0;
        grid[next.y][next.x] = 0;
        stack.push({ x: next.x, y: next.y });
      }
    }

    grid[1][1] = 0;
    grid[height - 2][width - 2] = 0;

    return {
      width: width,
      height: height,
      seed: seed,
      difficulty: difficulty,
      grid: grid,
      start: { x: 1, y: 1 },
      goal: { x: width - 2, y: height - 2 }
    };
  }

  function keyForBest(difficulty) {
    return "maze-runner-best-" + difficulty;
  }

  function keyForSave() {
    return "maze-runner-save";
  }

  function cloneMaze(maze) {
    return {
      width: maze.width,
      height: maze.height,
      seed: maze.seed,
      difficulty: maze.difficulty,
      grid: maze.grid.map(function (row) {
        return row.slice();
      }),
      start: { x: maze.start.x, y: maze.start.y },
      goal: { x: maze.goal.x, y: maze.goal.y }
    };
  }

  function createState(options) {
    var maze = options && options.maze ? cloneMaze(options.maze) : generateMaze(options);
    return {
      maze: maze,
      player: { x: maze.start.x, y: maze.start.y },
      steps: 0,
      elapsedMs: 0,
      startedAt: null,
      finishedAt: null,
      won: false
    };
  }

  function isOpen(maze, x, y) {
    return x >= 0 && y >= 0 && x < maze.width && y < maze.height && maze.grid[y][x] === 0;
  }

  function movePlayer(state, direction) {
    if (!state || state.won) {
      return false;
    }
    var vector = typeof direction === "string" ? DIRECTIONS[direction] : direction;
    if (!vector) {
      return false;
    }
    var nextX = state.player.x + vector.dx;
    var nextY = state.player.y + vector.dy;
    if (!isOpen(state.maze, nextX, nextY)) {
      return false;
    }
    state.player.x = nextX;
    state.player.y = nextY;
    state.steps += 1;
    if (nextX === state.maze.goal.x && nextY === state.maze.goal.y) {
      state.won = true;
      state.finishedAt = Date.now();
    }
    return true;
  }

  function findPath(maze) {
    var queue = [{ x: maze.start.x, y: maze.start.y, path: [] }];
    var visited = {};
    visited[maze.start.x + "," + maze.start.y] = true;

    while (queue.length > 0) {
      var current = queue.shift();
      if (current.x === maze.goal.x && current.y === maze.goal.y) {
        return current.path;
      }
      [
        { dx: 0, dy: -1, name: "up" },
        { dx: 1, dy: 0, name: "right" },
        { dx: 0, dy: 1, name: "down" },
        { dx: -1, dy: 0, name: "left" }
      ].forEach(function (direction) {
        var x = current.x + direction.dx;
        var y = current.y + direction.dy;
        var key = x + "," + y;
        if (!visited[key] && isOpen(maze, x, y)) {
          visited[key] = true;
          queue.push({ x: x, y: y, path: current.path.concat(direction.name) });
        }
      });
    }
    return null;
  }

  function isConnected(maze) {
    return Array.isArray(findPath(maze));
  }

  function serializeState(state) {
    return JSON.stringify({
      maze: state.maze,
      player: state.player,
      steps: state.steps,
      elapsedMs: state.elapsedMs,
      won: state.won,
      savedAt: Date.now()
    });
  }

  function restoreState(serialized) {
    var data = typeof serialized === "string" ? JSON.parse(serialized) : serialized;
    if (!data || !data.maze || !data.player) {
      throw new Error("Invalid saved maze state");
    }
    return {
      maze: cloneMaze(data.maze),
      player: { x: data.player.x, y: data.player.y },
      steps: Number(data.steps) || 0,
      elapsedMs: Number(data.elapsedMs) || 0,
      startedAt: null,
      finishedAt: null,
      won: Boolean(data.won)
    };
  }

  function saveState(storage, state) {
    storage.setItem(keyForSave(), serializeState(state));
  }

  function loadState(storage) {
    var value = storage.getItem(keyForSave());
    return value ? restoreState(value) : null;
  }

  function clearState(storage) {
    storage.removeItem(keyForSave());
  }

  function readBest(storage, difficulty) {
    var value = storage.getItem(keyForBest(difficulty));
    return value ? JSON.parse(value) : null;
  }

  function writeBest(storage, difficulty, score) {
    var current = readBest(storage, difficulty);
    var shouldWrite =
      !current ||
      score.elapsedMs < current.elapsedMs ||
      (score.elapsedMs === current.elapsedMs && score.steps < current.steps);

    if (shouldWrite) {
      var record = {
        difficulty: difficulty,
        elapsedMs: score.elapsedMs,
        steps: score.steps,
        seed: score.seed,
        achievedAt: new Date().toISOString()
      };
      storage.setItem(keyForBest(difficulty), JSON.stringify(record));
      return record;
    }
    return current;
  }

  function formatTime(ms) {
    var totalSeconds = Math.max(0, Math.floor(ms / 1000));
    var minutes = Math.floor(totalSeconds / 60);
    var seconds = totalSeconds % 60;
    return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  }

  return {
    DIFFICULTIES: DIFFICULTIES,
    DIRECTIONS: DIRECTIONS,
    generateMaze: generateMaze,
    createState: createState,
    movePlayer: movePlayer,
    isOpen: isOpen,
    isConnected: isConnected,
    findPath: findPath,
    serializeState: serializeState,
    restoreState: restoreState,
    saveState: saveState,
    loadState: loadState,
    clearState: clearState,
    readBest: readBest,
    writeBest: writeBest,
    formatTime: formatTime,
    keyForBest: keyForBest,
    keyForSave: keyForSave
  };
});
