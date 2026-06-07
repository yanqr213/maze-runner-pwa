(function () {
  "use strict";

  var Game = window.MazeRunnerGame;
  var storage = window.localStorage;
  var state = null;
  var timerId = null;
  var touchStart = null;

  var board = document.querySelector("[data-board]");
  var difficultySelect = document.querySelector("[data-difficulty]");
  var timeValue = document.querySelector("[data-time]");
  var stepsValue = document.querySelector("[data-steps]");
  var seedValue = document.querySelector("[data-seed]");
  var bestValue = document.querySelector("[data-best]");
  var statusValue = document.querySelector("[data-status]");
  var newButton = document.querySelector("[data-new]");
  var saveButton = document.querySelector("[data-save]");
  var resumeButton = document.querySelector("[data-resume]");
  var controls = document.querySelectorAll("[data-move]");

  function renderBoard() {
    board.innerHTML = "";
    board.style.setProperty("--maze-width", state.maze.width);
    board.style.setProperty("--maze-height", state.maze.height);

    for (var y = 0; y < state.maze.height; y += 1) {
      for (var x = 0; x < state.maze.width; x += 1) {
        var cell = document.createElement("div");
        cell.className = "cell";
        cell.setAttribute("role", "presentation");
        if (state.maze.grid[y][x] === 1) {
          cell.classList.add("wall");
        }
        if (x === state.maze.goal.x && y === state.maze.goal.y) {
          cell.classList.add("goal");
          cell.setAttribute("aria-label", "Goal");
        }
        if (x === state.player.x && y === state.player.y) {
          cell.classList.add("player");
          cell.setAttribute("aria-label", "Runner");
        }
        board.appendChild(cell);
      }
    }
  }

  function updateStats() {
    var elapsed = state.startedAt && !state.won ? state.elapsedMs + Date.now() - state.startedAt : state.elapsedMs;
    timeValue.textContent = Game.formatTime(elapsed);
    stepsValue.textContent = String(state.steps);
    seedValue.textContent = String(state.maze.seed);

    var best = Game.readBest(storage, state.maze.difficulty);
    bestValue.textContent = best ? Game.formatTime(best.elapsedMs) + " / " + best.steps + " steps" : "No record";
    statusValue.textContent = state.won
      ? "Solved in " + Game.formatTime(state.elapsedMs) + " and " + state.steps + " steps"
      : "Find the exit";
    resumeButton.disabled = !storage.getItem(Game.keyForSave());
  }

  function stopTimer() {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function startTimer() {
    if (state.won || timerId) {
      return;
    }
    state.startedAt = Date.now();
    timerId = window.setInterval(updateStats, 250);
  }

  function finishGame() {
    stopTimer();
    state.elapsedMs += Date.now() - state.startedAt;
    state.startedAt = null;
    Game.writeBest(storage, state.maze.difficulty, {
      elapsedMs: state.elapsedMs,
      steps: state.steps,
      seed: state.maze.seed
    });
    Game.clearState(storage);
  }

  function render() {
    renderBoard();
    updateStats();
  }

  function newGame(difficulty) {
    stopTimer();
    state = Game.createState({ difficulty: difficulty || difficultySelect.value });
    difficultySelect.value = state.maze.difficulty;
    render();
  }

  function resumeGame() {
    var saved = Game.loadState(storage);
    if (saved) {
      stopTimer();
      state = saved;
      difficultySelect.value = state.maze.difficulty;
      render();
    }
  }

  function handleMove(direction) {
    if (!state || state.won) {
      return;
    }
    startTimer();
    var moved = Game.movePlayer(state, direction);
    if (!moved) {
      return;
    }
    if (state.won) {
      finishGame();
    }
    render();
  }

  function handleKey(event) {
    if (Game.DIRECTIONS[event.code]) {
      event.preventDefault();
      handleMove(event.code);
    }
  }

  function handleTouchStart(event) {
    if (!event.touches || event.touches.length === 0) {
      return;
    }
    touchStart = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY
    };
  }

  function handleTouchEnd(event) {
    if (!touchStart || !event.changedTouches || event.changedTouches.length === 0) {
      return;
    }
    var touch = event.changedTouches[0];
    var dx = touch.clientX - touchStart.x;
    var dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) {
      return;
    }
    handleMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(function (error) {
        statusValue.textContent = "Offline cache unavailable: " + error.message;
      });
    }
  }

  difficultySelect.addEventListener("change", function () {
    newGame(difficultySelect.value);
  });
  newButton.addEventListener("click", function () {
    newGame(difficultySelect.value);
  });
  saveButton.addEventListener("click", function () {
    if (state) {
      if (state.startedAt) {
        state.elapsedMs += Date.now() - state.startedAt;
        state.startedAt = Date.now();
      }
      Game.saveState(storage, state);
      updateStats();
      statusValue.textContent = "Game saved";
    }
  });
  resumeButton.addEventListener("click", resumeGame);
  controls.forEach(function (button) {
    button.addEventListener("click", function () {
      handleMove(button.getAttribute("data-move"));
    });
  });
  window.addEventListener("keydown", handleKey);
  board.addEventListener("touchstart", handleTouchStart, { passive: true });
  board.addEventListener("touchend", handleTouchEnd, { passive: true });
  window.addEventListener("beforeunload", function () {
    if (state && !state.won) {
      if (state.startedAt) {
        state.elapsedMs += Date.now() - state.startedAt;
        state.startedAt = null;
      }
      Game.saveState(storage, state);
    }
  });

  document.documentElement.classList.remove("no-js");
  newGame("normal");
  registerServiceWorker();
})();
