
import { neighbors } from './gridUtils'

export function astar(grid, start, end) {
  const rows = grid.length
  const cols = grid[0].length
  const visited = []
  
  // gScore: cost from start to node
  const gScore = Array(rows).fill(null).map(() => Array(cols).fill(Infinity))
  // fScore: gScore + heuristic
  const fScore = Array(rows).fill(null).map(() => Array(cols).fill(Infinity))
  const previous = Array(rows).fill(null).map(() => Array(cols).fill(null))
  
  const startR = start[0], startC = start[1]
  gScore[startR][startC] = 0
  fScore[startR][startC] = heuristic(start, end)
  
  // Open set: [r, c, fScore]
  const openSet = [[startR, startC, fScore[startR][startC]]]
  
  while (openSet.length > 0) {
    // Sort by fScore
    openSet.sort((a, b) => a[2] - b[2])
    const [r, c] = openSet.shift()
    
    visited.push([r, c])
    
    if (r === end[0] && c === end[1]) {
      return { visited, path: reconstructPath(previous, end) }
    }
    
    for (const [nr, nc] of neighbors([r, c], rows, cols)) {
      if (grid[nr][nc] === 1) continue // Wall
      
      const tentativeG = gScore[r][c] + 1
      
      if (tentativeG < gScore[nr][nc]) {
        previous[nr][nc] = [r, c]
        gScore[nr][nc] = tentativeG
        fScore[nr][nc] = tentativeG + heuristic([nr, nc], end)
        
        // Add to open set if not already present
        if (!openSet.some(item => item[0] === nr && item[1] === nc)) {
          openSet.push([nr, nc, fScore[nr][nc]])
        } else {
          // Update fScore in openSet
          const index = openSet.findIndex(item => item[0] === nr && item[1] === nc)
          openSet[index][2] = fScore[nr][nc]
        }
      }
    }
  }
  
  return { visited, path: [] }
}

function heuristic(a, b) {
  // Manhattan distance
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
