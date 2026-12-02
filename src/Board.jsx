import { useRef, useState } from 'react'
import { SIZE, coordinates, indexOf, positionName } from './game.js'

const navigation = {
  ArrowLeft: [0, 0, -1], ArrowRight: [0, 0, 1],
  ArrowUp: [0, -1, 0], ArrowDown: [0, 1, 0],
  PageUp: [1, 0, 0], PageDown: [-1, 0, 0]
}

// The SVG overlay uses the same dimensions and shear as the CSS projection.
function project(index, reversed) {
  const [level, row, column] = coordinates(index)
  const x = 34 + column * 63
  const y = 34 + row * 63
  const base = 55 + (2 - level) * 127 + .62 * y
  return reversed ? [75 + x - .23 * y, base + .25 * (192 - x)]
    : [75 + x + .23 * y, base + .25 * x]
}

export default function Board({ game, flat, reversed, locked, selected, onSelect, onCancel }) {
  const cells = useRef([])
  const [tabCell, setTabCell] = useState(18)
  const aligned = new Set(game.lines.flat())

  function moveFocus(event, index) {
    if (event.key === 'Escape' && selected !== null) {
      event.preventDefault()
      onCancel()
      return
    }
    const offset = navigation[event.key]
    if (!offset || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    const next = coordinates(index).map((value, axis) => value + offset[axis])
    if (next.every(value => value >= 0 && value < SIZE)) cells.current[indexOf(...next)]?.focus()
  }

  return (
    <div className={`stage ${flat ? 'stage-flat' : 'stage-volume'}${reversed ? ' stage-reversed' : ''}`}>
      {!flat && <svg className="guides" aria-hidden="true" viewBox="0 0 360 458" preserveAspectRatio="none">
        <path d="M75 55v254 M267 103v254 M119 174v254 M311 222v254" />
      </svg>}
      {!flat && game.lines.length > 0 && <svg className="guides final-lines" aria-hidden="true" viewBox="0 0 360 458">
        {game.lines.map(([first, middle, last]) => <polyline key={first + '-' + last}
          points={[first, middle, last].map(index => project(index, reversed).join(',')).join(' ')} />)}
      </svg>}
      {[2, 1, 0].map(level => (
        <div className="layer" key={level} style={{ '--level': level }} role="group" aria-label={`Niveau ${level + 1}`}>
          <span className="layer-tag" aria-hidden="true">NIVEAU {level + 1}</span>
          <div className="tiles">
            {Array.from({ length: SIZE ** 2 }, (_, offset) => {
              const index = level * 9 + offset
              const mark = game.board[index]
              const inLine = aligned.has(index)
              return (
                <button
                  key={index}
                  ref={node => { cells.current[index] = node }}
                  type="button"
                  className={`tile${mark ? ` mark-${mark}` : ''}${inLine ? ' aligned' : ''}`}
                  aria-label={`${positionName(index)}, ${mark ?? 'vide'}${inLine ? ', dans un alignement final' : ''}`}
                  aria-pressed={selected === index}
                  aria-disabled={Boolean(mark) || locked}
                  tabIndex={index === tabCell ? 0 : -1}
                  onFocus={() => setTabCell(index)}
                  onKeyDown={event => moveFocus(event, index)}
                  onClick={() => { if (!mark && !locked) onSelect(index) }}
                >
                  <span className={mark ? 'symbol' : 'dot'} aria-hidden="true">{mark}</span>
                  {game.last === index && <span className="last-mark" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
