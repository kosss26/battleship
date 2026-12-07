const SIZE = 10
const REQUIRED = [1, 1, 1, 1, 2, 2, 2, 3, 3, 4]

export function validFleet(board) {
  if (!Array.isArray(board) || board.length !== SIZE ||
      !board.every(row => Array.isArray(row) && row.length === SIZE &&
                          row.every(cell => cell === 0 || cell === 1))) return false

  const visited = new Set()
  const ships = []
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== 1) continue
      if (board[r - 1]?.[c - 1] === 1 || board[r - 1]?.[c + 1] === 1) return false
      if (visited.has(r * SIZE + c)) continue
      const cells = [[r, c]]
      visited.add(r * SIZE + c)
      for (const [row, col] of cells) {
        for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
          const nr = row + dr, nc = col + dc
          if (board[nr]?.[nc] !== 1 || visited.has(nr * SIZE + nc)) continue
          visited.add(nr * SIZE + nc)
          cells.push([nr, nc])
        }
      }
      if (!cells.every(([row]) => row === r) && !cells.every(([, col]) => col === c)) return false
      ships.push(cells.length)
    }
  }
  return ships.length === REQUIRED.length && ships.sort((a,b) => a - b).every((n, i) => n === REQUIRED[i])
}
