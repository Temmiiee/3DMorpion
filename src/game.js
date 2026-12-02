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

function completesLine(board, index, mark) {
  return linesByCell[index].some(line => line.every(cell => cell === index || board[cell] === mark))
}

export function chooseBotMove(game, random = Math.random, difficulty = 'tactical') {
  if (game.result) return undefined
  const free = game.board.flatMap((owner, index) => owner === null ? [index] : [])
  if (difficulty === 'easy' || free.length === 0) return free[Math.floor(random() * free.length)]

  const { board, turn, rule } = game
  const opponent = other(turn)
  const completing = free.filter(index => completesLine(board, index, turn))
  let candidates = free

  if (rule === 'normal') {
    if (completing.length > 0) return completing[Math.floor(random() * completing.length)]
    const threats = free.filter(index => completesLine(board, index, opponent))
    // In a fork all replies lose immediately. Still take away one of the winning squares.
    if (threats.length > 0) candidates = threats
  } else {
    const safe = free.filter(index => !completing.includes(index))
    if (safe.length > 0) candidates = safe
  }

  if (difficulty === 'advanced') return chooseAdvancedMove(game, candidates, random)
  let best = -Infinity
  let choices = []
  for (const index of candidates) {
    // In misère, occupy a safe square for the opponent to leave their losing squares open.
    const score = rule === 'misere' ? Number(!completesLine(board, index, opponent)) : 0
    if (score > best) {
      best = score
      choices = []
    }
    if (score === best) choices.push(index)
  }
  return choices[Math.floor(random() * choices.length)]
}

// Search on a private board copy. Terminal outcomes outweigh every line heuristic.
function chooseAdvancedMove(game, allowed, random) {
  const misere = game.rule === 'misere'
  const board = [...game.board]
  const candidates = []
  let best = -Infinity

  function outcome(turn, cell, depth, remaining, alpha, beta) {
    board[cell] = turn
    let score
    if (completesLine(board, cell, turn)) {
      score = (misere ? -1 : 1) * (1000 + depth)
    } else if (remaining === 1) {
      score = 0
    } else {
      score = -search(other(turn), depth - 1, remaining - 1, -beta, -alpha)
    }
    board[cell] = null
    return score
  }

  function search(turn, depth, remaining, alpha, beta) {
    if (depth === 0) {
      const opponent = other(turn)
      const free = board.flatMap((mark, index) => mark === null ? [index] : [])
      if (!misere && free.some(index => completesLine(board, index, turn))) return 1000
      if (misere && free.every(index => completesLine(board, index, turn))) return -1000
      let score = 0
      for (const [a, b, c] of LINES) {
        const marks = [board[a], board[b], board[c]]
        const own = marks.filter(mark => mark === turn).length
        const enemy = marks.filter(mark => mark === opponent).length
        if (!enemy) score += own ** 2
        if (!own) score -= enemy ** 2
      }
      return misere ? -score : score
    }

    let bestReply = -Infinity
    for (let cell = 0; cell < CELL_COUNT; cell++) {
      if (board[cell] !== null) continue
      bestReply = Math.max(bestReply, outcome(turn, cell, depth, remaining, alpha, beta))
      alpha = Math.max(alpha, bestReply)
      if (alpha >= beta) break
    }
    return bestReply
  }

  const remaining = CELL_COUNT - game.moves
  const depth = remaining <= 8 ? Math.min(remaining, 6) : 3
  for (const cell of allowed) {
    const score = outcome(game.turn, cell, depth, remaining, -Infinity, Infinity)
    if (score > best) {
      best = score
      candidates.length = 0
    }
    if (score === best) candidates.push(cell)
  }
  return candidates[Math.floor(random() * candidates.length)]
}
