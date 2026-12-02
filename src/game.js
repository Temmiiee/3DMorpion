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

export function chooseBotMove(game, random = Math.random, difficulty = 'tactical') {
  if (game.result) return undefined
  if (difficulty === 'easy') {
    const free = game.board.flatMap((owner, index) => owner === null ? [index] : [])
    return free[Math.floor(random() * free.length)]
  }
  if (difficulty === 'advanced') return chooseAdvancedMove(game, random)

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


// Search on a private board copy. Terminal outcomes outweigh every line heuristic.
function chooseAdvancedMove(game, random) {
  const misere = game.rule === 'misere'
  const board = [...game.board]
  const candidates = []
  let best = -Infinity

  function outcome(turn, cell, depth, remaining, alpha, beta) {
    board[cell] = turn
    let score
    if (linesByCell[cell].some(line => line.every(index => board[index] === turn))) {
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
  for (let cell = 0; cell < CELL_COUNT; cell++) {
    if (board[cell] !== null) continue
    const score = outcome(game.turn, cell, depth, remaining, -Infinity, Infinity)
    if (score > best) {
      best = score
      candidates.length = 0
    }
    if (score === best) candidates.push(cell)
  }
  return candidates[Math.floor(random() * candidates.length)]
}
