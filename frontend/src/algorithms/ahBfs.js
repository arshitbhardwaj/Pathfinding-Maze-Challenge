
import { neighbors } from './gridUtils'

/**
 * Adaptive Heuristic BFS (AH-BFS)
 * A hybrid algorithm combining BFS's level-order traversal with A*'s heuristic guidance.
 * 
 * Priority Formula: P = BFS_Level + Manhattan_Distance
 * - BFS_Level: Cost from start node (g-score)
 * - Manhattan_Distance: Estimated cost to end node (h-score)
 */
export function ahBfs(grid, start, end) {
  const rows = grid.length
  const cols = grid[0].length
  const visited = []
  
  // BFS Level (Cost from start)
  const bfsLevel = Array(rows).fill(null).map(() => Array(cols).fill(Infinity))
  // Priority Score
  const priorityScore = Array(rows).fill(null).map(() => Array(cols).fill(Infinity))
  // Parent tracking for path reconstruction
  const previous = Array(rows).fill(null).map(() => Array(cols).fill(null))
  
  const startR = start[0], startC = start[1]
  
  // Initialize start node
  bfsLevel[startR][startC] = 0
  priorityScore[startR][startC] = 0 + manhattanDistance(start, end)
  
  // Priority Queue: [r, c, priority]
  // We use a simple array and sort it to simulate a priority queue (Min-Heap)
  const openSet = [[startR, startC, priorityScore[startR][startC]]]
  
  while (openSet.length > 0) {
    // Sort by priority (Ascending) - simluating min-heap extraction
    openSet.sort((a, b) => a[2] - b[2])
    const [r, c] = openSet.shift() // Dequeue node with lowest priority score
    
    // If we haven't visited this node yet (to avoid duplicates in visualization if re-added)
    // In strict BFS/A*, we might re-visit if we find a shorter path, but for unweighted grid, first visit is shortest.
    // However, we track order for animation.
    visited.push([r, c])
    
    // Check if reached end
    if (r === end[0] && c === end[1]) {
      return { visited, path: reconstructPath(previous, end) }
    }
    
    // Explore neighbors
    for (const [nr, nc] of neighbors([r, c], rows, cols)) {
      if (grid[nr][nc] === 1) continue // Respect Walls
      
      const newLevel = bfsLevel[r][c] + 1
      
      // If we found a shorter path to this neighbor (standard relaxation)
      if (newLevel < bfsLevel[nr][nc]) {
        previous[nr][nc] = [r, c]
        bfsLevel[nr][nc] = newLevel
        
        // Calculate Priority: BFS Level + Heuristic
        const heuristic = manhattanDistance([nr, nc], end)
        priorityScore[nr][nc] = newLevel + heuristic
        
        // Add to priority queue if not present (or update if using a real heap, here we just push)
        // For simple array implementation, checking existence prevents massive duplicates
        const existingIdx = openSet.findIndex(item => item[0] === nr && item[1] === nc)
        if (existingIdx === -1) {
          openSet.push([nr, nc, priorityScore[nr][nc]])
        } else {
          // Update priority if new one is better
          if (priorityScore[nr][nc] < openSet[existingIdx][2]) {
             openSet[existingIdx][2] = priorityScore[nr][nc]
          }
        }
      }
    }
  }
  
  // No path found
  return { visited, path: [] }
}

function manhattanDistance(a, b) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
}

function reconstructPath(previous, end) {
  const path = []
  let curr = end
  while (curr) {
    path.unshift(curr)
    curr = previous[curr[0]][curr[1]]
  }
  return path
}
