
import { neighbors } from './gridUtils'

export function dijkstra(grid, start, end) {
  const rows = grid.length
  const cols = grid[0].length
  const visited = []
  const distances = Array(rows).fill(null).map(() => Array(cols).fill(Infinity))
  const previous = Array(rows).fill(null).map(() => Array(cols).fill(null))
  
  distances[start[0]][start[1]] = 0
  
  // Priority queue mock (array of [r, c, distance])
  const pq = [[start[0], start[1], 0]]
  
  while (pq.length > 0) {
    // Sort by distance (min-heap simulation)
    pq.sort((a, b) => a[2] - b[2])
    const [r, c, d] = pq.shift()
    
    // If we found a shorter path already, skip
    if (d > distances[r][c]) continue
    
    visited.push([r, c])
    
    if (r === end[0] && c === end[1]) {
      return { visited, path: reconstructPath(previous, end) }
    }
    
    for (const [nr, nc] of neighbors([r, c], rows, cols)) {
      if (grid[nr][nc] === 1) continue // Wall
      
      const newDist = d + 1
      if (newDist < distances[nr][nc]) {
        distances[nr][nc] = newDist
        previous[nr][nc] = [r, c]
        pq.push([nr, nc, newDist])
      }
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
