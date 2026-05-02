
import React from 'react'

const algorithmInfo = {
  bfs: {
    title: 'Breadth-First Search (BFS)',
    desc: 'Explores all neighbors at the present depth prior to moving on to the nodes at the next depth level.',
    complexity: 'O(V + E)',
    pros: 'Guarantees the shortest path in an unweighted grid.',
    cons: 'Can be slow as it explores all directions equally.',
    better: 'A* is generally faster because it uses heuristics to guide the search towards the target.'
  },
  dfs: {
    title: 'Depth-First Search (DFS)',
    desc: 'Explores as far as possible along each branch before backtracking.',
    complexity: 'O(V + E)',
    pros: 'Memory efficient, good for finding *any* path.',
    cons: 'Does NOT guarantee the shortest path. Can get lost in deep paths.',
    better: 'BFS or A* are better for finding the shortest path.'
  },
  dijkstra: {
    title: 'Dijkstra\'s Algorithm',
    desc: 'Finds the shortest path between nodes in a graph, which may represent, for example, road networks.',
    complexity: 'O((V + E) log V)',
    pros: 'Guarantees the shortest path. Works with weighted edges (though this grid is unweighted).',
    cons: 'Can be slower than A* because it explores in all directions uniformly.',
    better: 'A* is often faster for point-to-point pathfinding due to heuristics.'
  },
  astar: {
    title: 'A* Search Algorithm',
    desc: 'Uses heuristics to estimate the cost to the goal, prioritizing paths that seem more promising.',
    complexity: 'O(E)',
    pros: 'Much faster than Dijkstra/BFS. Guarantees shortest path if heuristic is admissible.',
    cons: 'Heuristic calculation adds slight overhead. Performance depends on the heuristic.',
    better: 'This is usually the best choice for pathfinding on a grid.'
  },
  ahbfs: {
    title: 'Adaptive Heuristic BFS (AH-BFS)',
    desc: 'A hybrid algorithm that combines the level-order traversal of BFS with the heuristic guidance of A*. It uses the priority formula: Cost = BFS_Level + Manhattan_Distance.',
    complexity: 'O(E)',
    pros: 'Explores fewer nodes than standard BFS while still guaranteeing the shortest path (like A*). Hybrid approach good for demonstration.',
    cons: 'Slightly more complex to implement than standard BFS due to priority queue overhead.',
    better: 'This serves as an optimized version of BFS, bridging the gap between BFS and A*.'
  }
}

export default function LearningSection({ algorithm, stats }) {
  const info = algorithmInfo[algorithm]
  
  if (!info) return null

  return (
    <div className="neon-card mt-6 p-6">
      <h2 className="mb-4 text-2xl font-black neon-title">{info.title}</h2>
      
      {stats && (
        <div className="mb-6 grid gap-3 rounded-lg border border-cyan-500/20 bg-slate-950/60 p-4 md:grid-cols-4">
          <div className="rounded border border-cyan-500/20 bg-slate-950/50 p-3">
            <p className="text-xs uppercase tracking-wide text-cyan-300">Visited Nodes</p>
            <p className="text-xl font-bold">{stats.visitedCount}</p>
          </div>
          <div className="rounded border border-cyan-500/20 bg-slate-950/50 p-3">
            <p className="text-xs uppercase tracking-wide text-cyan-300">Path Length</p>
            <p className="text-xl font-bold">{stats.pathLength}</p>
          </div>
          <div className="rounded border border-cyan-500/20 bg-slate-950/50 p-3">
            <p className="text-xs uppercase tracking-wide text-cyan-300">Time Taken</p>
            <p className="text-xl font-bold">{stats.timeTaken} ms</p>
          </div>
          {stats.customNote && (
            <div className="rounded border border-green-500/30 bg-green-950/30 p-3">
              <p className="text-xs uppercase tracking-wide text-green-300">Note</p>
              <p className="text-sm text-green-100">{stats.customNote}</p>
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-cyan-100">How it works</h3>
          <p className="text-cyan-100/80">{info.desc}</p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-green-500/30 bg-green-950/20 p-3">
            <h3 className="font-semibold text-green-300">Advantages</h3>
            <p className="text-cyan-100/80">{info.pros}</p>
          </div>
          <div className="rounded-lg border border-red-500/30 bg-red-950/20 p-3">
            <h3 className="font-semibold text-red-300">Disadvantages</h3>
            <p className="text-cyan-100/80">{info.cons}</p>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-cyan-100">Complexity</h3>
          <code className="rounded bg-slate-950 px-2 py-1 text-cyan-300">{info.complexity}</code>
        </div>

        <div className="rounded border-l-4 border-cyan-400 bg-cyan-950/20 p-4">
          <h3 className="font-semibold text-cyan-200">Comparison Insight</h3>
          <p className="text-cyan-100/80">{info.better}</p>
        </div>
      </div>
    </div>
  )
}
