import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CENTER, LINES, chooseBotMove, coordinates, other, play, startGame } from '../src/game.js'

const settings = { rule: 'normal', opponent: 'local', human: 'X' }

test('the 49 lines are unique, continuous and can be completed in either rule', () => {
  assert.equal(new Set(LINES.map(line => line.join())).size, 49)
  for (const [a, b, c] of LINES) {
    assert.ok(coordinates(b).every((mid, axis) => mid * 2 === coordinates(a)[axis] + coordinates(c)[axis]))
    for (const rule of ['normal', 'misere']) {
      const game = startGame({ ...settings, rule }, 'X')
      const board = Array(27).fill(null)
      board[a] = board[c] = 'O'
      const next = play({ ...game, board, moves: 2, turn: 'O' }, b)
      const winner = rule === 'normal' ? 'O' : 'X'
      assert.equal(next.result, winner)
      assert.equal(next.scores[winner], 1)
      assert.deepEqual(next.lines, [[a, b, c]])
      assert.equal(play(next, 0), next)
      assert.equal(board[b], null)
    }
  }
})

test('the toss assigns the center and the other side starts', () => {
  for (const toss of ['X', 'O']) {
    for (const rule of ['normal', 'misere']) {
      const game = startGame({ ...settings, rule }, toss)
      const center = rule === 'normal' ? toss : other(toss)
      assert.equal(game.board[CENTER], center)
      assert.equal(game.turn, other(center))
      for (const invalid of [-1, 27, CENTER, 1.5, '2']) assert.equal(play(game, invalid), game)
      const moved = play(game, 0)
      assert.equal(moved.board[0], game.turn)
      assert.equal(moved.turn, center)
    }
  }
})

test('the bot takes a win, blocks immediate losses and avoids completing its own misère line', () => {
  const game = startGame(settings, 'X')
  const board = Array(27).fill(null)
  board[0] = board[1] = 'O'
  assert.equal(chooseBotMove({ ...game, board, moves: 2, turn: 'O' }), 2)
  assert.equal(chooseBotMove({ ...game, board, moves: 2, turn: 'X' }), 2)
  assert.notEqual(chooseBotMove({ ...game, board, moves: 2, turn: 'O', rule: 'misere' }, () => 0), 2)
})

test('a full board with no line on the final move increments the draw count', () => {
  const game = startGame(settings, 'X')
  const board = Array(27).fill('X')
  board[0] = null
  assert.equal(play({ ...game, board, moves: 26, turn: 'O' }, 0).scores.draw, 1)
})

test('difficulty changes bot decisions and preserves the source board', () => {
  const game = startGame(settings, 'X')
  const board = Array(27).fill(null)
  board[0] = board[1] = 'O'
  const position = { ...game, board, moves: 2, turn: 'O' }
  assert.equal(chooseBotMove(position, () => .9, 'easy'), 24)
  assert.equal(chooseBotMove(position, () => 0, 'advanced'), 2)
  assert.equal(chooseBotMove({ ...position, turn: 'X' }, () => 0, 'advanced'), 2)
  assert.notEqual(chooseBotMove({ ...position, rule: 'misere' }, () => 0, 'advanced'), 2)
  assert.equal(board[2], null)
  assert.equal(chooseBotMove({ ...position, result: 'draw' }, () => 0, 'easy'), undefined)
})

test('difficult blocks a single threat and removes one winning square in a fork', () => {
  const opening = [6, 26].reduce(play, startGame(settings, 'X'))
  const fork = [23, 4].reduce(play, opening)
  for (const random of [() => 0, () => .999]) {
    assert.equal(chooseBotMove(opening, random, 'advanced'), 0)
    assert.ok([0, 22].includes(chooseBotMove(fork, random, 'advanced')))
  }
})
