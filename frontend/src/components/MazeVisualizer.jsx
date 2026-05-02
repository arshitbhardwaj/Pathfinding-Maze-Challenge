import React, { useState, useEffect, useRef } from "react";
import api from "../services/api";
import { bfs } from "../algorithms/bfs";
import { dfs } from "../algorithms/dfs";
import { dijkstra } from "../algorithms/dijkstra";
import { astar } from "../algorithms/astar";
import { ahBfs } from "../algorithms/ahBfs";
import LearningSection from "./LearningSection";
import { findStartEnd } from "../algorithms/gridUtils";


const DEFAULT_ROWS = 20;
const DEFAULT_COLS = 40;
const SPEED_PRESETS = {
  slow: { visited: 20, path: 36 },
  normal: { visited: 10, path: 20 },
  fast: { visited: 5, path: 12 },
};

const createGrid = (rows, cols) => {
  const grid = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      row.push(0);
    }
    grid.push(row);
  }
  // Default Start and End positions - ensure they are within bounds
  const startR = Math.floor(rows / 2);
  const startC = Math.floor(cols * 0.15);
  const endR = Math.floor(rows / 2);
  const endC = Math.floor(cols * 0.85);

  if (grid[startR] && grid[startR][startC] !== undefined) grid[startR][startC] = 2;
  if (grid[endR] && grid[endR][endC] !== undefined) grid[endR][endC] = 3;
  
  return grid;
};

export default function MazeVisualizer() {
  const [rows, setRows] = useState(DEFAULT_ROWS);
  const [cols, setCols] = useState(DEFAULT_COLS);
  const [grid, setGrid] = useState(createGrid(DEFAULT_ROWS, DEFAULT_COLS));
  const [algorithm, setAlgorithm] = useState("bfs");
  const [isRunning, setIsRunning] = useState(false);
  const [stats, setStats] = useState(null);
  const [mouseIsPressed, setMouseIsPressed] = useState(false);
  const [nodeType, setNodeType] = useState("wall"); // wall, start, end
  const [presets, setPresets] = useState([]);
  const [speedMode, setSpeedMode] = useState("normal");
  const [runStatus, setRunStatus] = useState("Idle");
  const [progress, setProgress] = useState(0);
  const [unlockToasts, setUnlockToasts] = useState([]);

  useEffect(() => {
    fetchPresets();
  }, []);

  useEffect(() => {
    if (!unlockToasts.length) return undefined;
    const timeout = setTimeout(() => {
      setUnlockToasts((prev) => prev.slice(1));
    }, 2800);
    return () => clearTimeout(timeout);
  }, [unlockToasts]);

  const fetchPresets = async () => {
    try {
      const { data } = await api.get("/mazes/presets");
      setPresets(data.mazes);
    } catch (e) {
      console.error("Failed to fetch presets");
    }
  };

  const loadPreset = (presetId) => {
    const preset = presets.find((p) => p._id === presetId);
    if (preset) {
      // If loading a preset, we might need to adjust rows/cols to match preset if it has fixed size
      // For now, assuming presets match default or we just load the grid.
      // If preset grid size differs, we should probably update rows/cols state too.
      setGrid(preset.grid);
      setRows(preset.grid.length);
      setCols(preset.grid[0].length);
      clearVisuals();
      setStats(null);
    }
  };

  const timeouts = useRef([]);
  const activeRunRef = useRef(0);

  const handleMouseDown = (r, c) => {
    if (isRunning) return;
    setMouseIsPressed(true);
    toggleNode(r, c);
  };

  const handleMouseEnter = (r, c) => {
    if (!mouseIsPressed || isRunning) return;
    // If setting start/end, don't support dragging (it's weird to have multiple starts while dragging)
    // unless we implement "move" logic. For now, limit drag to walls.
    if (nodeType !== "wall") return;
    toggleNode(r, c);
  };

  const handleMouseUp = () => {
    setMouseIsPressed(false);
  };

  const toggleNode = (r, c) => {
    setGrid((prev) => {
      const newGrid = prev.map((row) => [...row]);
      const current = newGrid[r][c];

      // If we are trying to set a wall, don't overwrite start/end
      if (nodeType === "wall") {
        if (current === 2 || current === 3) return newGrid;
        newGrid[r][c] = current === 1 ? 0 : 1;
      }
      // If setting start
      else if (nodeType === "start") {
        if (current === 3) return newGrid; // Don't overwrite end

        // Remove existing start
        for (let i = 0; i < rows; i++) {
          for (let j = 0; j < cols; j++) {
            if (newGrid[i][j] === 2) newGrid[i][j] = 0;
          }
        }
        newGrid[r][c] = 2;
      }
      // If setting end
      else if (nodeType === "end") {
        if (current === 2) return newGrid; // Don't overwrite start

        // Remove existing end
        for (let i = 0; i < rows; i++) {
          for (let j = 0; j < cols; j++) {
            if (newGrid[i][j] === 3) newGrid[i][j] = 0;
          }
        }
        newGrid[r][c] = 3;
      }

      return newGrid;
    });
  };

  const runAlgorithm = async () => {
    if (isRunning) return;
    activeRunRef.current += 1;
    const runId = activeRunRef.current;
    setIsRunning(true);
    setRunStatus("Computing route");
    setProgress(0);
    clearVisuals();

    const { start, end } = findStartEnd(grid);
    if (!start || !end) {
      alert("Start or End node missing!");
      setIsRunning(false);
      setRunStatus("Missing start or end");
      return;
    }

    let result;
    const startTime = performance.now();

    switch (algorithm) {
      case "bfs":
        result = bfs(grid, start, end);
        break;
      case "dfs":
        result = dfs(grid, start, end);
        break;
      case "dijkstra":
        result = dijkstra(grid, start, end);
        break;
      case "astar":
        result = astar(grid, start, end);
        break;
      case "ahbfs":
        result = ahBfs(grid, start, end);
        break;
      default:
        result = bfs(grid, start, end);
    }

    const endTime = performance.now();
    const duration = (endTime - startTime).toFixed(2);

    setRunStatus("Animating");
    await animate(result.visited, result.path, runId);
    if (runId !== activeRunRef.current) return;

    setStats({
      visitedCount: result.visited.length,
      pathLength: result.path.length,
      timeTaken: duration,
      customNote:
        algorithm === "ahbfs" ? "Explores fewer nodes than BFS" : null,
    });
    try {
      const { data } = await api.post("/mazes/analytics", {
        algorithm,
        mazeName: "Custom Visualizer Grid",
        visitedCount: result.visited.length,
        pathLength: result.path.length,
        durationMs: Number(duration),
        source: "visualizer",
      });
      if (data?.unlockedAchievements?.length) {
        setUnlockToasts((prev) => [...prev, ...data.unlockedAchievements]);
      }
    } catch (e) {
      console.error("Failed to save run analytics");
    }
    setProgress(100);
    setRunStatus(result.path.length > 0 ? "Completed" : "No path found");
    setIsRunning(false);
  };

  const animate = (visited, path, runId) => {
    return new Promise((resolve) => {
      const timing = SPEED_PRESETS[speedMode] || SPEED_PRESETS.normal;
      const totalSteps = Math.max(1, visited.length + path.length);
      let visitedDone = 0;

      visited.forEach((node, i) => {
        const timeout = setTimeout(() => {
          if (runId !== activeRunRef.current) return;
          const cell = document.getElementById(`node-${node[0]}-${node[1]}`);
          if (
            cell &&
            !cell.classList.contains("node-start") &&
            !cell.classList.contains("node-end")
          ) {
            cell.classList.add("node-visited");
          }
          visitedDone += 1;
          setProgress(Math.min(90, Math.round((visitedDone / totalSteps) * 100)));
        }, i * timing.visited);
        timeouts.current.push(timeout);
      });

      const pathDelay = visited.length * timing.visited;

      setTimeout(() => {
        path.forEach((node, i) => {
          const timeout = setTimeout(() => {
            if (runId !== activeRunRef.current) return;
            const cell = document.getElementById(`node-${node[0]}-${node[1]}`);
            if (
              cell &&
              !cell.classList.contains("node-start") &&
              !cell.classList.contains("node-end")
            ) {
              cell.classList.add("node-path");
            }
            setProgress(Math.round(((visited.length + i + 1) / totalSteps) * 100));
          }, i * timing.path);
          timeouts.current.push(timeout);
        });
        const completeTimeout = setTimeout(resolve, path.length * timing.path + 80);
        timeouts.current.push(completeTimeout);
      }, pathDelay);
      const backupTimeout = setTimeout(resolve, pathDelay + path.length * timing.path + 150);
      timeouts.current.push(backupTimeout);
    });
  };

  const clearVisuals = () => {
    timeouts.current.forEach((t) => clearTimeout(t));
    timeouts.current = [];

    // Clear DOM classes
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = document.getElementById(`node-${r}-${c}`);
        if (cell) {
          cell.classList.remove("node-visited", "node-path");
        }
      }
    }
    setProgress(0);
  };

  const resetGrid = () => {
    activeRunRef.current += 1;
    clearVisuals();
    setGrid(createGrid(rows, cols));
    setStats(null);
    setIsRunning(false);
    setNodeType("wall");
    setRunStatus("Grid reset");
  };

  const handleResize = () => {
    let r = parseInt(rows);
    let c = parseInt(cols);
    if (isNaN(r) || r < 5) r = 5;
    if (isNaN(c) || c < 5) c = 5;
    if (r > 50) r = 50;
    if (c > 100) c = 100;
    
    setRows(r);
    setCols(c);
    clearVisuals();
    setGrid(createGrid(r, c));
    setStats(null);
    setIsRunning(false);
    setRunStatus("Grid resized");
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      {unlockToasts.length > 0 && (
        <div className="fixed right-4 top-20 z-50 flex w-[320px] flex-col gap-2">
          {unlockToasts.map((item, idx) => (
            <div key={`${item.code}-${idx}`} className="rounded-lg border border-green-500/40 bg-green-950/90 p-3 shadow-lg">
              <p className="text-xs uppercase tracking-wide text-green-300">Achievement unlocked</p>
              <p className="font-semibold text-green-100">{item.title}</p>
              <p className="text-xs text-green-200/80">{item.description}</p>
            </div>
          ))}
        </div>
      )}
      <div className="neon-card w-full p-4 md:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/20 pb-4">
          <div>
            <h2 className="text-xl font-black tracking-wide neon-title md:text-2xl">Pathfinding Control Deck</h2>
            <p className="mt-1 text-sm text-cyan-100/75">
              Tip: choose wall mode and drag your mouse to draw quickly.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="neon-pill">Tool: {nodeType.toUpperCase()}</span>
            <span className="neon-pill">Status: {runStatus}</span>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-cyan-500/20 bg-slate-950/40 p-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-cyan-300">Algorithm</p>
            <select
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value)}
              disabled={isRunning}
              className="w-full rounded border border-cyan-500/30 bg-slate-950/70 p-2 text-sm text-cyan-100"
            >
              <option value="bfs">Breadth-First Search (BFS)</option>
              <option value="dfs">Depth-First Search (DFS)</option>
              <option value="dijkstra">Dijkstra's Algorithm</option>
              <option value="astar">A* Algorithm</option>
              <option value="ahbfs">AH-BFS (Custom Algorithm)</option>
            </select>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs text-cyan-200/70">Speed</span>
              <select
                value={speedMode}
                onChange={(e) => setSpeedMode(e.target.value)}
                disabled={isRunning}
                className="w-full rounded border border-cyan-500/30 bg-slate-950/70 p-1.5 text-xs text-cyan-100"
              >
                <option value="slow">Slow</option>
                <option value="normal">Normal</option>
                <option value="fast">Fast</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-cyan-500/20 bg-slate-950/40 p-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-cyan-300">Grid Setup</p>
            {presets.length > 0 && (
              <select
                onChange={(e) => loadPreset(e.target.value)}
                disabled={isRunning}
                className="mb-2 w-full rounded border border-cyan-500/30 bg-slate-950/70 p-2 text-sm text-cyan-100"
              >
                <option value="">Load Preset...</option>
                {presets.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
            <div className="flex items-center gap-2">
              <label className="text-xs text-cyan-300">R</label>
              <input
                type="number"
                value={rows}
                onChange={(e) => setRows(e.target.value)}
                className="w-14 rounded border border-cyan-500/30 bg-slate-950/70 p-1 text-center text-xs"
                min="5" max="50"
              />
              <label className="text-xs text-cyan-300">C</label>
              <input
                type="number"
                value={cols}
                onChange={(e) => setCols(e.target.value)}
                className="w-14 rounded border border-cyan-500/30 bg-slate-950/70 p-1 text-center text-xs"
                min="5" max="100"
              />
              <button onClick={handleResize} disabled={isRunning} className="neon-btn px-2 py-1 text-xs">Resize</button>
            </div>
          </div>

          <div className="rounded-lg border border-cyan-500/20 bg-slate-950/40 p-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-cyan-300">Tools</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setNodeType("start")} disabled={isRunning} className="neon-btn px-3 py-1.5 text-xs">Set Start</button>
              <button onClick={() => setNodeType("end")} disabled={isRunning} className="neon-btn px-3 py-1.5 text-xs">Set End</button>
              <button onClick={() => setNodeType("wall")} disabled={isRunning} className="neon-btn px-3 py-1.5 text-xs">Draw Walls</button>
              <button onClick={clearVisuals} disabled={isRunning} className="neon-btn px-3 py-1.5 text-xs">Clear Path</button>
              <button onClick={resetGrid} disabled={isRunning} className="neon-btn px-3 py-1.5 text-xs">Reset Grid</button>
            </div>
          </div>

          <div className="rounded-lg border border-cyan-500/20 bg-slate-950/40 p-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-cyan-300">Run Controls</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={runAlgorithm}
                disabled={isRunning}
                className="neon-btn neon-btn-primary px-5 py-2 text-sm font-bold"
              >
                {isRunning ? "Running..." : "Visualize"}
              </button>
              <div className="min-w-[170px] flex-1 rounded border border-cyan-500/25 bg-slate-950/70 p-2">
                <div className="mb-1 flex items-center justify-between text-[11px] text-cyan-200/80">
                  <span>{runStatus}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1.5 w-full rounded bg-slate-800">
                  <div className="h-full rounded bg-cyan-400 transition-all duration-200" style={{ width: `${progress}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 grid gap-2 text-xs text-cyan-100/80 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded border border-cyan-500/20 bg-slate-950/45 p-2">Legend: <span className="text-green-400">S Start</span> / <span className="text-red-400">E End</span></div>
          <div className="rounded border border-cyan-500/20 bg-slate-950/45 p-2">Visited nodes glow cyan, final path glows amber.</div>
          <div className="rounded border border-cyan-500/20 bg-slate-950/45 p-2">Onboarding: draw walls, then run algorithm.</div>
          <div className="rounded border border-cyan-500/20 bg-slate-950/45 p-2">Use presets for quick demos and teaching sessions.</div>
        </div>
      </div>

      <div
        className={`grid mode-${nodeType} max-h-[70vh] max-w-full select-none overflow-auto rounded-lg border-2 border-cyan-500/30 bg-[#0b1221] p-2 shadow-[0_0_25px_rgba(34,197,94,0.2)]`}
        style={{ gridTemplateColumns: `repeat(${cols}, 25px)` }}
        onMouseLeave={handleMouseUp}
      >
        {grid.map((row, r) =>
          row.map((val, c) => {
            // Conditional base classes to ensure color persistence
            let className =
              "w-[25px] h-[25px] border border-gray-700 grid-cell flex items-center justify-center font-bold text-xs rounded-sm";

            if (val === 0) className += " bg-[#0d1b2a]";
            else if (val === 1)
              className +=
                " node-wall bg-gray-800 dark:bg-gray-600 animate-pop";
            else if (val === 2)
              className += " node-start bg-green-500 text-white";
            else if (val === 3) className += " node-end bg-red-500 text-white";

            return (
              <div
                key={`${r}-${c}`}
                id={`node-${r}-${c}`}
                className={className}
                onMouseDown={() => handleMouseDown(r, c)}
                onMouseEnter={() => handleMouseEnter(r, c)}
                onMouseUp={handleMouseUp}
              >
                {val === 2 && "S"}
                {val === 3 && "E"}
              </div>
            );
          }),
        )}
      </div>

      <LearningSection algorithm={algorithm} stats={stats} />

      <style jsx global>{`
        .node-start {
          box-shadow: 0 0 10px rgba(34, 197, 94, 0.65);
        }
        .node-end {
          box-shadow: 0 0 10px rgba(239, 68, 68, 0.65);
        }
        .node-wall {
          box-shadow: inset 0 0 6px rgba(148, 163, 184, 0.35);
        }
        /* Mode-specific Hover Effects */
        .mode-start .grid-cell:hover:not(.node-start):not(.node-end) {
          background-color: rgba(34, 197, 94, 0.7) !important;
          cursor: crosshair;
        }
        .mode-end .grid-cell:hover:not(.node-start):not(.node-end) {
          background-color: rgba(239, 68, 68, 0.7) !important;
          cursor: crosshair;
        }
        .mode-wall .grid-cell:hover:not(.node-start):not(.node-end) {
          background-color: rgba(55, 65, 81, 0.6) !important;
          cursor: cell;
        }

        .node-visited {
          animation: visitedAnimation 0.6s ease-out forwards;
        }
        .node-path {
          animation: pathAnimation 0.45s ease-out forwards;
        }
        @keyframes visitedAnimation {
          0% {
            transform: scale(0.3);
            background-color: rgba(0, 0, 66, 0.75);
            border-radius: 100%;
          }
          50% {
            background-color: rgba(17, 104, 217, 0.75);
          }
          100% {
            transform: scale(1);
            background-color: rgba(0, 190, 218, 0.75);
          }
        }
        @keyframes pathAnimation {
          0% {
            transform: scale(0.6);
            background-color: #f6e05e;
          }
          50% {
            transform: scale(1.2);
            background-color: #f6ad55;
          }
          100% {
            transform: scale(1);
            background-color: #f6e05e;
          }
        }
        .animate-pop {
          animation: pop 0.3s ease-out;
        }
        @keyframes pop {
          0% {
            transform: scale(0.8);
          }
          50% {
            transform: scale(1.2);
          }
          100% {
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  );
}
