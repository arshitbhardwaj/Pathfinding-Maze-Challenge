
import React from 'react'
import { Link } from 'react-router-dom'
import MazeVisualizer from '../components/MazeVisualizer'

export default function Dashboard() {
  return (
    <div className="mx-auto w-full">
      <div className="neon-card mb-6 flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="neon-pill inline-flex">Visualizer Control Center</p>
          <h1 className="mt-3 text-2xl font-black md:text-3xl neon-title">Algorithm Visualizer</h1>
          <p className="mt-2 text-sm text-cyan-100/75">
            Build custom mazes, switch algorithms instantly, and inspect each run with clear metrics.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/map" className="neon-btn px-4 py-2 font-semibold">Try Map Mode</Link>
          <Link to="/compare" className="neon-btn neon-btn-primary px-4 py-2 font-semibold">Compare Algorithms</Link>
          <Link to="/history" className="neon-btn px-4 py-2 font-semibold">View History</Link>
        </div>
      </div>
      <MazeVisualizer />
    </div>
  )
}
