import React, { useState } from 'react'
import { astar } from '../algorithms/astar'
import { findStartEnd } from '../algorithms/gridUtils'

const ROWS = 15
const COLS = 30

const createMapGrid = () => {
  const grid = []
  for (let r = 0; r < ROWS; r++) {
    const row = []
    for (let c = 0; c < COLS; c++) {
      // Random obstacles for "terrain"
      if (Math.random() < 0.2) row.push(1)
      else row.push(0)
    }
    grid.push(row)
  }
  grid[2][2] = 2 // Start (Home)
  grid[12][28] = 3 // End (Destination)
  return grid
}

export default function MapPage() {
  const [grid, setGrid] = useState(createMapGrid())
  const [pathStats, setPathStats] = useState(null)

  const runNavigation = async () => {
    // Clear previous visuals
    document.querySelectorAll('.map-node-path').forEach(el => el.classList.remove('map-node-path'))
    
    const { start, end } = findStartEnd(grid)
    const result = astar(grid, start, end)
    
    setPathStats({
      distance: result.path.length,
      steps: result.visited.length
    })

    // Animate path
    result.path.forEach((node, i) => {
      setTimeout(() => {
        const el = document.getElementById(`map-node-${node[0]}-${node[1]}`)
        if (el) el.classList.add('map-node-path')
      }, i * 50)
    })
  }

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-8">
      <div className="neon-card mb-8 p-6">
        <h1 className="mb-2 text-3xl font-black neon-title">Real-world Navigation Simulator</h1>
        <p className="text-cyan-100/80">
          This demo uses the <strong>A* Algorithm</strong>, which is the standard for GPS navigation systems (like Google Maps).
          It uses a heuristic (distance estimate) to find the shortest path efficiently.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1">
          <div
            className="grid gap-1 overflow-hidden rounded-xl border border-cyan-500/30 bg-slate-950 p-4 shadow-inner"
            style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
          >
            {grid.map((row, r) => 
              row.map((val, c) => {
                let color = 'bg-[#0d1b2a]'
                let content = ''
                
                if (val === 1) { color = 'bg-gray-700'; content = '🏢' } // Building
                else if (val === 2) { color = 'bg-green-500'; content = '🏠' } // Start
                else if (val === 3) { color = 'bg-red-500'; content = '📍' } // End
                
                return (
                  <div
                    key={`${r}-${c}`}
                    id={`map-node-${r}-${c}`}
                    className={`aspect-square flex items-center justify-center text-xs rounded-sm transition-all duration-300 ${color}`}
                  >
                    {content}
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="w-full lg:w-80 space-y-6">
          <div className="neon-card p-6">
            <h2 className="text-xl font-bold mb-4">Navigation Control</h2>
            <button 
              onClick={runNavigation}
              className="neon-btn neon-btn-primary w-full py-3 font-bold"
            >
              Calculate Route
            </button>
            <button 
              onClick={() => {
                document.querySelectorAll('.map-node-path').forEach(el => el.classList.remove('map-node-path'))
                setGrid(createMapGrid())
                setPathStats(null)
              }}
              className="neon-btn mt-3 w-full py-2 font-semibold"
            >
              New Map
            </button>
          </div>

          {pathStats && (
            <div className="rounded-xl border border-green-500/30 bg-green-950/20 p-6">
              <h3 className="mb-2 text-lg font-bold text-green-300">Route Found!</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Distance:</span>
                  <span className="font-bold">{pathStats.distance} units</span>
                </div>
                <div className="flex justify-between">
                  <span>Nodes Explored:</span>
                  <span className="font-bold">{pathStats.steps}</span>
                </div>
                <div className="mt-4 text-sm text-green-200/80">
                  A* found the optimal path by prioritizing nodes closer to the destination.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .map-node-path {
          background-color: #3b82f6 !important;
          box-shadow: 0 0 10px #3b82f6;
          z-index: 10;
        }
      `}</style>
    </div>
  )
}
