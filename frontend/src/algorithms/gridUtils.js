export function neighbors([r, c], rows, cols) {
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]]
  const res = []
  for (const [dr, dc] of dirs) {
    const nr = r + dr, nc = c + dc
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) res.push([nr, nc])
  }
  return res
}

export function findStartEnd(grid) {
  let start = null, end = null
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      if (grid[r][c] === 2) start = [r, c]
      if (grid[r][c] === 3) end = [r, c]
    }
  }
  return { start, end }
}
