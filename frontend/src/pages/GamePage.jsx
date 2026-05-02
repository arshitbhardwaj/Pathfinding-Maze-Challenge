import React, { useState, useEffect, useRef, useCallback } from 'react'
import { bfs } from '../algorithms/bfs'
import { dfs } from '../algorithms/dfs'
import { dijkstra } from '../algorithms/dijkstra'
import { astar } from '../algorithms/astar'
import { ahBfs } from '../algorithms/ahBfs'

// ─── Algorithm registry ──────────────────────────────────────────────────────
const ALGOS = { BFS: bfs, DFS: dfs, Dijkstra: dijkstra, 'A*': astar, 'AH-BFS': ahBfs }
const ALGO_COLORS = { BFS: '#22d3ee', DFS: '#a855f7', Dijkstra: '#f59e0b', 'A*': '#22c55e', 'AH-BFS': '#f43f5e' }

const STATUS_LABEL = {
  idle: 'Ready',
  playing: '🎮 Playing',
  won: '🏆 Won!',
  solving: '🔄 Solving…',
  done: '✅ Done',
}

// ─── Maze generation (recursive backtracking DFS) ────────────────────────────
function generateMaze(rows, cols) {
  // Ensure odd dimensions so walls align cleanly
  const R = rows % 2 === 0 ? rows + 1 : rows
  const C = cols % 2 === 0 ? cols + 1 : cols
  // Start with all walls
  const grid = Array.from({ length: R }, () => Array(C).fill(1))
  const vis = Array.from({ length: R }, () => Array(C).fill(false))

  function carve(r, c) {
    vis[r][c] = true
    grid[r][c] = 0
    // Shuffle 4 directions (step 2 to skip over wall cell)
    const dirs = [[-2, 0], [2, 0], [0, -2], [0, 2]].sort(() => Math.random() - 0.5)
    for (const [dr, dc] of dirs) {
      const nr = r + dr
      const nc = c + dc
      if (nr >= 1 && nr < R - 1 && nc >= 1 && nc < C - 1 && !vis[nr][nc]) {
        grid[r + dr / 2][c + dc / 2] = 0 // remove wall between
        carve(nr, nc)
      }
    }
  }

  carve(1, 1)
  grid[1][1] = 2       // start
  grid[R - 2][C - 2] = 3 // end
  return { grid, R, C }
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function GamePage() {
  const [rowInput, setRowInput] = useState(15)
  const [colInput, setColInput] = useState(21)
  const [grid, setGrid] = useState(null)
  const [rows, setRows] = useState(15)
  const [cols, setCols] = useState(21)
  const [player, setPlayer] = useState([1, 1])
  const [status, setStatus] = useState('idle')
  const [visitedSet, setVisitedSet] = useState(new Set())
  const [pathSet, setPathSet] = useState(new Set())
  const [moves, setMoves] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [algo, setAlgo] = useState('BFS')
  const [history, setHistory] = useState([])
  const [toast, setToast] = useState(null)
  const [activeTab, setActiveTab] = useState('stats')
  const [isMouseDown, setIsMouseDown] = useState(false)

  // Refs to avoid stale closures in event listeners / intervals
  const gridRef = useRef(null)
  const rowsRef = useRef(15)
  const colsRef = useRef(21)
  const statusRef = useRef('idle')
  const movesRef = useRef(0)
  const startTimeRef = useRef(null)
  const animRef = useRef(null)
  const timerRef = useRef(null)

  // ── Toast helper ─────────────────────────────────────────────────────────
  const showToast = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }, [])

  // ── Generate maze ─────────────────────────────────────────────────────────
  const doGenerate = useCallback(() => {
    clearInterval(animRef.current)
    clearInterval(timerRef.current)
    const r = Math.max(5, Math.min(35, Number(rowInput)))
    const c = Math.max(5, Math.min(35, Number(colInput)))
    const { grid: g, R, C } = generateMaze(r, c)

    gridRef.current = g
    rowsRef.current = R
    colsRef.current = C
    movesRef.current = 0
    startTimeRef.current = null
    statusRef.current = 'idle'

    setGrid(g)
    setRows(R)
    setCols(C)
    setPlayer([1, 1])
    setStatus('idle')
    setVisitedSet(new Set())
    setPathSet(new Set())
    setMoves(0)
    setElapsed(0)
  }, [rowInput, colInput])

  // Generate immediately on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { doGenerate() }, [])

  // Cleanup and globals
  useEffect(() => {
    const onUp = () => setIsMouseDown(false)
    window.addEventListener('mouseup', onUp)
    window.addEventListener('touchend', onUp)
    
    return () => {
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('touchend', onUp)
      clearInterval(timerRef.current)
      clearInterval(animRef.current)
    }
  }, [])

  // ── Start / Pause toggle ─────────────────────────────────────────────────
  const doStartStop = useCallback(() => {
    if (statusRef.current === 'playing') {
      clearInterval(timerRef.current)
      statusRef.current = 'idle'
      setStatus('idle')
      return
    }
    if (['idle', 'done', 'won'].includes(statusRef.current)) {
      if (statusRef.current !== 'idle') {
        // clear old path if we were done/won
        setVisitedSet(new Set())
        setPathSet(new Set())
        setPlayer([1, 1])
        movesRef.current = 0
        setMoves(0)
      }
      setElapsed(0)
      startTimeRef.current = Date.now()
      statusRef.current = 'playing'
      setStatus('playing')
      timerRef.current = setInterval(() => {
        setElapsed(Date.now() - startTimeRef.current)
      }, 100)
    }
  }, [])

  // ── Reset ─────────────────────────────────────────────────────────────────
  const doReset = useCallback(() => {
    clearInterval(animRef.current)
    clearInterval(timerRef.current)
    movesRef.current = 0
    startTimeRef.current = null
    statusRef.current = 'idle'
    setPlayer([1, 1])
    setStatus('idle')
    setVisitedSet(new Set())
    setPathSet(new Set())
    setMoves(0)
    setElapsed(0)
  }, [])

  // ── Manual Movement (Keyboard & Mouse) ───────────────────────────────────
  const tryMoveTo = useCallback((r, c) => {
    if (statusRef.current !== 'playing' && statusRef.current !== 'idle') return
    
    setPlayer(prev => {
      const g = gridRef.current
      const [pr, pc] = prev
      const dr = Math.abs(r - pr)
      const dc = Math.abs(c - pc)
      
      // Must move exactly 1 step hor/vert, or 0 if starting click on self
      if (!((dr === 1 && dc === 0) || (dr === 0 && dc === 1) || (dr === 0 && dc === 0))) return prev
      if (g[r][c] === 1) return prev

      if (statusRef.current === 'idle') {
        doStartStop() // auto start the clock
      }

      if (dr !== 0 || dc !== 0) {
        movesRef.current += 1
        setMoves(movesRef.current)
      }

      if (g[r][c] === 3 && statusRef.current !== 'won') {
        clearInterval(timerRef.current)
        const time = Date.now() - startTimeRef.current
        setElapsed(time)
        statusRef.current = 'won'
        setStatus('won')
        showToast('🎉 You solved the maze!')
        setHistory(h => [{
          type: 'manual',
          algo: '—',
          moves: movesRef.current,
          pathLength: movesRef.current,
          time,
          won: true,
          gridSize: `${rowsRef.current}×${colsRef.current}`,
          ts: Date.now(),
        }, ...h])
      }
      return [r, c]
    })
  }, [doStartStop, showToast])

  const onTouchMove = useCallback((e) => {
    if (statusRef.current !== 'playing' && statusRef.current !== 'idle') return
    const touch = e.touches[0]
    const elem = document.elementFromPoint(touch.clientX, touch.clientY)
    if (!elem || !elem.id || !elem.id.startsWith('cell-')) return
    const parts = elem.id.split('-')
    const r = parseInt(parts[1], 10)
    const c = parseInt(parts[2], 10)
    tryMoveTo(r, c)
  }, [tryMoveTo])

  useEffect(() => {
    const DIR_MAP = {
      ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
      w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1],
      W: [-1, 0], S: [1, 0], A: [0, -1], D: [0, 1],
    }

    function onKey(e) {
      if ((statusRef.current !== 'playing' && statusRef.current !== 'idle') || !gridRef.current) return
      const dir = DIR_MAP[e.key]
      if (!dir) return
      e.preventDefault()

      setPlayer(prev => {
        const pr = prev[0] + dir[0]
        const pc = prev[1] + dir[1]
        setTimeout(() => tryMoveTo(pr, pc), 0)
        return prev
      })
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tryMoveTo])

  // ── Algorithm solver ──────────────────────────────────────────────────────
  const doSolve = useCallback((selectedAlgo) => {
    const g = gridRef.current
    if (!g) return
    if (statusRef.current === 'solving' || statusRef.current === 'playing') return

    clearInterval(animRef.current)
    clearInterval(timerRef.current)

    const R = rowsRef.current
    const C = colsRef.current

    setVisitedSet(new Set())
    setPathSet(new Set())
    setPlayer([1, 1])
    movesRef.current = 0
    setMoves(0)
    setElapsed(0)
    statusRef.current = 'solving'
    setStatus('solving')

    const algoFn = ALGOS[selectedAlgo]
    const t0 = performance.now()
    const { visited, path } = algoFn(g, [1, 1], [R - 2, C - 2])
    const solveMs = Math.round(performance.now() - t0)

    // Animate visited cells
    let i = 0
    const vSet = new Set()
    const BATCH_V = Math.max(1, Math.floor(visited.length / 120)) // adaptive speed

    animRef.current = setInterval(() => {
      for (let b = 0; b < BATCH_V && i < visited.length; b++, i++) {
        vSet.add(`${visited[i][0]},${visited[i][1]}`)
      }
      setVisitedSet(new Set(vSet))

      if (i >= visited.length) {
        clearInterval(animRef.current)
        // Now animate solution path
        let j = 0
        const pSet = new Set()
        animRef.current = setInterval(() => {
          if (j < path.length) {
            pSet.add(`${path[j][0]},${path[j][1]}`)
            setPathSet(new Set(pSet))
            setPlayer([path[j][0], path[j][1]])
            j++
          } else {
            clearInterval(animRef.current)
            const won = path.length > 0
            statusRef.current = 'done'
            setStatus('done')
            showToast(
              won
                ? `✅ ${selectedAlgo} found path: ${path.length} steps in ${solveMs}ms`
                : `❌ ${selectedAlgo} found no path!`
            )
            setHistory(h => [{
              type: 'algo',
              algo: selectedAlgo,
              moves: visited.length,
              pathLength: path.length,
              time: solveMs,
              won,
              gridSize: `${R}×${C}`,
              ts: Date.now(),
            }, ...h])
          }
        }, 35)
      }
    }, 10)
  }, [showToast])

  // ── Cell type classifier ─────────────────────────────────────────────────
  const getCellType = useCallback((r, c) => {
    if (!grid) return 'wall'
    if (grid[r][c] === 1) return 'wall'
    if (player[0] === r && player[1] === c) return 'player'
    if (pathSet.has(`${r},${c}`)) return 'solution'
    if (visitedSet.has(`${r},${c}`)) return 'visited'
    if (grid[r][c] === 2) return 'start'
    if (grid[r][c] === 3) return 'end'
    return 'open'
  }, [grid, player, pathSet, visitedSet])

  // Responsive controls
  const isDisabled = status === 'solving' || status === 'playing'

  return (
    <div className="mx-auto w-full max-w-7xl">
      {/* Toast */}
      {toast && (
        <div className="fixed right-4 top-20 z-50 neon-card px-5 py-3 text-sm font-semibold text-cyan-200 shadow-2xl border-cyan-400/40"
          style={{ animation: 'fadeSlide 0.3s ease' }}>
          {toast}
        </div>
      )}

      {/* Page header */}
      <div className="neon-card mb-5 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="neon-pill">🎮 Interactive</span>
            <h1 className="mt-2 text-2xl font-black neon-title md:text-3xl">Maze Game</h1>
            <p className="mt-1 text-sm text-cyan-100/70">
              Solve by pressing arrow keys / dragging your mouse on the grid — or click an algorithm below to race.
            </p>
          </div>
          <div className={`rounded-xl border px-4 py-2 text-center text-sm font-bold ${
            status === 'won' || status === 'done' ? 'border-green-400/40 bg-green-900/20 text-green-300' :
            status === 'playing' ? 'border-cyan-400/40 bg-cyan-900/20 text-cyan-300' :
            status === 'solving' ? 'border-purple-400/40 bg-purple-900/20 text-purple-300' :
            'border-cyan-400/20 bg-slate-900/50 text-cyan-200/60'
          }`}>
            {STATUS_LABEL[status]}
          </div>
        </div>
      </div>

      {/* ── Controls ── */}
      <div className="neon-card mb-5 p-4">
        <div className="flex flex-wrap items-end gap-3">
          {/* Grid size */}
          <div className="flex items-end gap-2">
            <label className="flex flex-col gap-1 text-xs text-cyan-100/60">
              Rows
              <input
                type="number" min={5} max={35} value={rowInput}
                onChange={e => setRowInput(e.target.value)}
                className="w-16 rounded border border-cyan-400/30 bg-slate-900 px-2 py-1.5 text-sm text-cyan-100 outline-none focus:border-cyan-400/60"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-cyan-100/60">
              Cols
              <input
                type="number" min={5} max={35} value={colInput}
                onChange={e => setColInput(e.target.value)}
                className="w-16 rounded border border-cyan-400/30 bg-slate-900 px-2 py-1.5 text-sm text-cyan-100 outline-none focus:border-cyan-400/60"
              />
            </label>
            <button onClick={doGenerate} className="neon-btn px-4 py-2 text-sm font-semibold">
              🎲 Generate
            </button>
          </div>

          {/* Player controls */}
          <div className="flex items-end gap-2">
            <button
              onClick={doStartStop}
              disabled={!grid || status === 'solving'}
              className={`neon-btn px-4 py-2 text-sm font-semibold ${status === 'playing' ? 'neon-btn-primary' : ''}`}
            >
              {status === 'playing' ? '⏸ Pause' : '▶ Start'}
            </button>
            <button onClick={doReset} disabled={!grid} className="neon-btn px-4 py-2 text-sm font-semibold">
              🔄 Reset
            </button>
          </div>

          {/* Algo solver */}
          <div className="ml-auto flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-xs text-cyan-100/60">
              Algorithm
              <select
                value={algo}
                onChange={e => setAlgo(e.target.value)}
                className="rounded border border-cyan-400/30 bg-slate-900 px-2 py-1.5 text-sm text-cyan-100 outline-none focus:border-cyan-400/60"
                disabled={isDisabled}
              >
                {Object.keys(ALGOS).map(a => <option key={a}>{a}</option>)}
              </select>
            </label>
            <button
              onClick={() => doSolve(algo)}
              disabled={!grid || isDisabled}
              className="neon-btn neon-btn-primary px-4 py-2 text-sm font-semibold"
            >
              🤖 Solve
            </button>
          </div>
        </div>

        {/* Quick-solve buttons for all algos */}
        <div className="mt-3 flex flex-wrap gap-2 border-t border-cyan-400/10 pt-3">
          <span className="self-center text-xs text-cyan-100/50 mr-1">Quick solve:</span>
          {Object.keys(ALGOS).map(a => (
            <button
              key={a}
              onClick={() => { setAlgo(a); doSolve(a) }}
              disabled={!grid || isDisabled}
              className="neon-btn px-3 py-1 text-xs font-semibold"
              style={{ borderColor: isDisabled ? undefined : ALGO_COLORS[a] + '66', color: isDisabled ? undefined : ALGO_COLORS[a] }}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      {/* ── Main: maze + dashboard ── */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start w-full">

        {/* Maze grid */}
        <div className="neon-card flex flex-1 items-center justify-center p-2 md:p-6 w-full min-w-0 overflow-hidden">
          {grid ? (
            <div
              className="touch-none select-none"
              onTouchMove={onTouchMove}
              onMouseLeave={() => setIsMouseDown(false)}
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gap: '1px',
                background: '#04090f',
                borderRadius: '6px',
                overflow: 'hidden',
                boxShadow: '0 0 32px rgba(34,211,238,0.08)',
                width: '100%',
                aspectRatio: `${cols} / ${rows}`,
                maxHeight: '65vh',
                maxWidth: `calc(65vh * ${cols} / ${rows})`,
                margin: '0 auto',
                cursor: status === 'solving' ? 'wait' : 'pointer',
              }}
            >
              {grid.flatMap((row, r) =>
                row.map((_, c) => (
                  <div
                    key={`${r}-${c}`}
                    id={`cell-${r}-${c}`}
                    className={`game-cell game-cell--${getCellType(r, c)}`}
                    style={{ width: '100%', height: '100%' }}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      setIsMouseDown(true)
                      tryMoveTo(r, c)
                    }}
                    onMouseEnter={() => {
                      if (isMouseDown) tryMoveTo(r, c)
                    }}
                    onTouchStart={(e) => {
                      setIsMouseDown(true)
                      tryMoveTo(r, c)
                    }}
                  />
                ))
              )}
            </div>
          ) : (
            <p className="text-sm text-cyan-100/40">Click Generate to create a maze</p>
          )}
        </div>

        {/* Dashboard side panel */}
        <div className="flex w-full flex-col gap-4 lg:w-72 xl:w-80 flex-shrink-0">
          {/* Tab switcher */}
          <div className="flex rounded-xl border border-cyan-400/15 bg-slate-900/60 p-1">
            {['stats', 'history', 'legend'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold capitalize transition-all ${
                  activeTab === tab
                    ? 'bg-cyan-400/15 text-cyan-300'
                    : 'text-cyan-100/40 hover:text-cyan-100/70'
                }`}
              >
                {tab === 'stats' ? '📊 Stats' : tab === 'history' ? '📋 History' : '🗺️ Legend'}
              </button>
            ))}
          </div>

          {activeTab === 'stats' && (
            <div className="neon-card p-4">
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['Status', STATUS_LABEL[status]],
                  ['Moves', moves],
                  ['Time', `${(elapsed / 1000).toFixed(1)}s`],
                  ['Grid', `${rows}×${cols}`],
                  ['Algorithm', algo],
                  ['Path', pathSet.size || '—'],
                  ['Visited', visitedSet.size || '—'],
                  ['Cells', rows * cols],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-cyan-400/10 bg-slate-900/50 px-3 py-2">
                    <div className="text-[10px] text-cyan-100/50 uppercase tracking-wide">{label}</div>
                    <div className="mt-0.5 truncate font-semibold text-cyan-200 text-sm">{value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="neon-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-cyan-300">Run History</h2>
                {history.length > 0 && (
                  <button
                    onClick={() => setHistory([])}
                    className="text-[10px] text-cyan-100/40 hover:text-red-400 transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
              {history.length === 0 ? (
                <p className="text-xs text-cyan-100/40">No runs yet. Play or solve a maze!</p>
              ) : (
                <div className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
                  {history.map((r, i) => (
                    <div key={i} className="rounded-lg border border-cyan-400/10 bg-slate-900/50 px-3 py-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-semibold ${r.type === 'algo' ? 'text-purple-300' : 'text-cyan-300'}`}>
                          {r.type === 'algo' ? `🤖 ${r.algo}` : '🧑 Manual'}
                        </span>
                        <span className={`text-xs font-bold ${r.won ? 'text-green-400' : 'text-red-400'}`}>
                          {r.won ? '✓ Solved' : '✗ Failed'}
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] text-cyan-100/50 flex flex-wrap gap-x-2">
                        <span>{r.gridSize}</span>
                        <span>·</span>
                        <span>{r.type === 'algo' ? `${r.pathLength} path` : `${r.moves} moves`}</span>
                        <span>·</span>
                        <span>{r.time}ms</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'legend' && (
            <div className="neon-card p-4">
              <h2 className="mb-3 text-sm font-bold text-cyan-300">How to Play</h2>
              <p className="mb-3 text-xs text-cyan-100/60 leading-relaxed">
                Click and <strong className="text-cyan-300">drag your mouse</strong> (or finger) along the grid to trace a path, or use{' '}
                <strong className="text-cyan-300">Arrow Keys</strong>. Moving instantly starts the timer. Reach the{' '}
                <strong className="text-red-400">red cell</strong> to win!
              </p>
              <div className="flex flex-col gap-2 mb-4">
                {[
                  ['#22d3ee', 'Player (you)', 'Moves with arrow keys / WASD'],
                  ['#22c55e', 'Start', 'Your starting position'],
                  ['#ef4444', 'End / Goal', 'Reach here to win!'],
                  ['#4f46e5', 'Visited', 'Cells explored by algorithm'],
                  ['#f59e0b', 'Solution Path', 'Shortest path found'],
                  ['#060e1e', 'Wall', 'Cannot pass through'],
                ].map(([color, label, desc]) => (
                  <div key={label} className="flex items-start gap-2.5">
                    <span className="mt-0.5 inline-block h-4 w-4 flex-shrink-0 rounded-sm" style={{ background: color }} />
                    <div>
                      <div className="text-xs font-semibold text-cyan-200">{label}</div>
                      <div className="text-[10px] text-cyan-100/50">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <h2 className="mb-2 text-sm font-bold text-cyan-300">Algorithms</h2>
              {Object.keys(ALGOS).map(a => (
                <div key={a} className="flex items-center gap-2 mb-1.5">
                  <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ background: ALGO_COLORS[a] }} />
                  <span className="text-xs text-cyan-100/70">{a}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile touch controls */}
      <div className="mt-5 neon-card p-4 md:hidden">
        <p className="text-xs text-cyan-100/50 mb-3 text-center">Touch Controls</p>
        <div className="flex flex-col items-center gap-1">
          <button
            onTouchStart={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))}
            className="neon-btn w-14 h-10 text-lg flex items-center justify-center"
          >↑</button>
          <div className="flex gap-1">
            <button
              onTouchStart={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))}
              className="neon-btn w-14 h-10 text-lg flex items-center justify-center"
            >←</button>
            <button
              onTouchStart={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))}
              className="neon-btn w-14 h-10 text-lg flex items-center justify-center"
            >↓</button>
            <button
              onTouchStart={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))}
              className="neon-btn w-14 h-10 text-lg flex items-center justify-center"
            >→</button>
          </div>
        </div>
      </div>
    </div>
  )
}
