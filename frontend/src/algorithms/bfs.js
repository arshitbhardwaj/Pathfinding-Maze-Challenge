
import { neighbors } from './gridUtils'

export function bfs(grid, start, end) {
  const rows = grid.length
  const cols = grid[0].length
  const visited = []
  const previous = Array(rows).fill(null).map(() => Array(cols).fill(null))
  const visitedBool = Array(rows).fill(null).map(() => Array(cols).fill(false))
  
  const queue = [start]
  visitedBool[start[0]][start[1]] = true
  
  while (queue.length > 0) {
    const [r, c] = queue.shift()
    
    visited.push([r, c])
    
    if (r === end[0] && c === end[1]) {
      return { visited, path: reconstructPath(previous, end) }
    }
    
    for (const [nr, nc] of neighbors([r, c], rows, cols)) {
      if (grid[nr][nc] === 1) continue // Wall
      if (visitedBool[nr][nc]) continue
      
      visitedBool[nr][nc] = true
      previous[nr][nc] = [r, c]
      queue.push([nr, nc])
    }
  }
  
  return { visited, path: [] }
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
