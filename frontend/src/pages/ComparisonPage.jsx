
import React from 'react'
import { Link } from 'react-router-dom'
import AlgorithmComparison from '../components/AlgorithmComparison'

export default function ComparisonPage() {
  return (
    <div className="mx-auto w-full">
      <div className="neon-card mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="neon-btn px-3 py-1.5 text-sm">Back to Dashboard</Link>
          <h1 className="text-2xl font-black md:text-3xl neon-title">Algorithm Comparison</h1>
        </div>
        <p className="text-sm text-cyan-100/75">Benchmark all algorithms on the same maze and rank them by outcome quality.</p>
      </div>
      <AlgorithmComparison />
    </div>
  )
}
