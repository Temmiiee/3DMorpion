export const SIZE = 3
export const CELL_COUNT = SIZE ** 3
export const CENTER = 13
export const other = symbol => symbol === 'X' ? 'O' : 'X'

export function indexOf(level, row, column) {
  return level * 9 + row * 3 + column
}

export function coordinates(index) {
  return [Math.floor(index / 9), Math.floor(index / 3) % 3, index % 3]
}

export function positionName(index) {
  const [level, row, column] = coordinates(index)
  return `niveau ${level + 1}, ligne ${row + 1}, colonne ${column + 1}`
}

export const LINES = []
// Each line has exactly one middle cell and two symmetric endpoints.
for (let middle = 0; middle < CELL_COUNT; middle++) {
  for (let first = 0; first < middle; first++) {
    const last = coordinates(middle).map((value, axis) => 2 * value - coordinates(first)[axis])
    if (last.every(value => value >= 0 && value < SIZE)) {
      LINES.push([first, middle, indexOf(...last)])
    }
  }
}

const linesByCell = Array.from({ length: CELL_COUNT }, () => [])
for (const line of LINES) {
  for (const cell of line) linesByCell[cell].push(line)
}

export function startGame(settings, toss, scores = { X: 0, O: 0, draw: 0 }, round = 1) {
  const board = Array(CELL_COUNT).fill(null)
  const center = settings.rule === 'misere' ? other(toss) : toss
  board[CENTER] = center
  return {
    ...settings, board, round, scores, toss, center,
    turn: other(center), moves: 1, result: null, lines: [], last: null
  }
}

export function play(game, cell) {
  if (game.result || !Number.isInteger(cell) || game.board[cell] !== null) return game

  const board = [...game.board]
  board[cell] = game.turn
  const lines = linesByCell[cell].filter(line => line.every(index => board[index] === game.turn))
  const moves = game.moves + 1
  const result = lines.length
    ? (game.rule === 'misere' ? other(game.turn) : game.turn)
    : (moves === CELL_COUNT ? 'draw' : null)

  return {
    ...game, board, lines, moves, result, last: cell,
    turn: result ? game.turn : other(game.turn),
    scores: result ? { ...game.scores, [result]: game.scores[result] + 1 } : game.scores
  }
}

export function chooseBotMove(game, random = Math.random) {
  const candidates = []
  let best = -Infinity
  for (const [index, owner] of game.board.entries()) {
    if (owner !== null) continue
    const next = play(game, index)
    let score = 0
    if (next.result === game.turn) score = 100
    else if (next.result === other(game.turn)) score = -100
    else if (!next.result) {
      // Prefer positions that give the opponent fewer immediate wins.
      const replies = next.board.reduce((count, cell, reply) =>
        count + Number(cell === null && play(next, reply).result === next.turn), 0)
      score = -replies
    }
    if (score > best) {
      best = score
      candidates.length = 0
    }
    if (score === best) candidates.push(index)
  }
  return candidates[Math.floor(random() * candidates.length)]
}
