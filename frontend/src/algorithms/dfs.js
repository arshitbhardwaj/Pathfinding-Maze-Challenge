
import { neighbors } from './gridUtils'

export function dfs(grid, start, end) {
  const rows = grid.length
  const cols = grid[0].length
  const visited = []
  const previous = Array(rows).fill(null).map(() => Array(cols).fill(null))
  const visitedBool = Array(rows).fill(null).map(() => Array(cols).fill(false))
  
  const stack = [start]
  
  while (stack.length > 0) {
    const [r, c] = stack.pop()
    
    if (visitedBool[r][c]) continue
    visitedBool[r][c] = true
    visited.push([r, c])
    
    if (r === end[0] && c === end[1]) {
      return { visited, path: reconstructPath(previous, end) }
    }
    
    // Reverse neighbors to make DFS look more "natural" (up/right/down/left order usually)
    const n = neighbors([r, c], rows, cols)
    
    for (const [nr, nc] of n) {
      if (grid[nr][nc] === 1) continue // Wall
      if (visitedBool[nr][nc]) continue
      
      previous[nr][nc] = [r, c]
      stack.push([nr, nc])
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
