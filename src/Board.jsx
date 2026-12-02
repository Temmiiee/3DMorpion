import { useLayoutEffect, useRef, useState } from 'react'
import { SIZE, coordinates, indexOf, positionName } from './game.js'

import Cube from './Cube.jsx'
import { CUBE_WIDTH, CUBE_HEIGHT, cellOrigin, cubeProjector } from './cubeProjection.js'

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

export default function Board({ game, cube, camera, onCameraChange, reversed, locked, selected, onSelect, onCancel }) {
  const cells = useRef([])
  const [tabCell, setTabCell] = useState(18)
  const pendingFocus = useRef(null)
  const [activeLevel, activeRow, activeColumn] = coordinates(tabCell)
  const [focused, setFocused] = useState(null)
  const projection = cubeProjector(camera)
  const aligned = new Set(game.lines.flat())

  useLayoutEffect(() => {
    if (pendingFocus.current === tabCell) {
      pendingFocus.current = null
      cells.current[tabCell]?.focus()
    }
  }, [tabCell])

  function focusCell(index) {
    if (cube && coordinates(index)[0] !== activeLevel) {
      pendingFocus.current = index
      setTabCell(index)
    } else {
      cells.current[index]?.focus()
    }
  }

  function moveFocus(event, index) {
    if (event.key === 'Escape' && selected !== null) {
      event.preventDefault()
      onCancel()
      return
    }
    const offset = navigation[event.key]
    if (!offset || event.altKey || event.ctrlKey || event.metaKey) return

    const [level, row, column] = coordinates(index)
    const direction = event.key === 'ArrowUp' ? 1 : -1
    const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown'
    if (event.shiftKey && !vertical) return
    event.preventDefault()

    const next = vertical && event.shiftKey
      ? [level + direction, row, column]
      : [level + offset[0], row + offset[1], column + offset[2]]
    if (next.every(value => value >= 0 && value < SIZE)) focusCell(indexOf(...next))
  }

  return (
    <>
      <div className="cube-levels" role="group" aria-label="Niveau à jouer">
        {[2, 1, 0].map(height => <button key={height} type="button" className="secondary"
          aria-pressed={height === activeLevel} onClick={() => focusCell(indexOf(height, activeRow, activeColumn))}>
          Niveau {height + 1}
        </button>)}
      </div>
      <div className={`stage ${cube ? 'stage-cube' : 'stage-volume'}${reversed ? ' stage-reversed' : ''}`}>
        {cube && <Cube game={game} project={projection} camera={camera} onCameraChange={onCameraChange}
          level={activeLevel} aligned={aligned} selected={selected} focused={focused} locked={locked}
          onSelect={index => {
            focusCell(index)
            onSelect(index)
          }} />}
        {!cube && <svg className="guides" aria-hidden="true" viewBox="0 0 360 458" preserveAspectRatio="none">
          <path d="M75 55v254 M267 103v254 M119 174v254 M311 222v254" />
        </svg>}
        {!cube && game.lines.length > 0 && <svg className="guides final-lines" aria-hidden="true" viewBox="0 0 360 458">
          {game.lines.map(([first, middle, last]) => <polyline key={first + '-' + last}
            points={[first, middle, last].map(index => project(index, reversed).join(',')).join(' ')} />)}
        </svg>}
        {[2, 1, 0].map(level => (
          <div className="layer" key={level} style={{ '--level': level }} role="group" aria-label={`Niveau ${level + 1}`} hidden={cube && level !== activeLevel}>
            <span className="layer-tag" aria-hidden="true">NIVEAU {level + 1}</span>
            <div className="tiles">
              {Array.from({ length: SIZE ** 2 }, (_, offset) => {
                const index = level * 9 + offset
                const mark = game.board[index]
                const inLine = aligned.has(index)
                const point = cube ? projection(cellOrigin(index).map((value, axis) => value + (axis === 1 ? 1 : .5))) : null
                return (
                  <button
                    key={index}
                    ref={node => { cells.current[index] = node }}
                    type="button"
                    className={`tile${mark ? ` mark-${mark}` : ''}${inLine ? ' aligned' : ''}`}
                    style={point ? { left: `${point.x / CUBE_WIDTH * 100}%`, top: `${point.y / CUBE_HEIGHT * 100}%` } : undefined}
                    aria-label={`${positionName(index)}, ${mark ?? 'vide'}${inLine ? ', dans un alignement final' : ''}`}
                    aria-pressed={selected === index}
                    aria-disabled={Boolean(mark) || locked}
                    tabIndex={index === tabCell ? 0 : -1}
                    onFocus={event => {
                      setTabCell(index)
                      setFocused(event.currentTarget.matches(':focus-visible') ? index : null)
                    }}
                    onBlur={() => setFocused(null)}
                    onKeyDown={event => moveFocus(event, index)}
                    onClick={() => { if (!mark && !locked) onSelect(index) }}
                  >
                    <span className={mark ? 'symbol' : 'dot'} aria-hidden="true" key={mark ?? 'empty'}>{mark}</span>
                    {game.last === index && <span className="last-mark" aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
