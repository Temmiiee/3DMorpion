import { useRef, useState } from 'react'
import { SIZE, indexOf } from './game.js'
import { CUBE_WIDTH, CUBE_HEIGHT, cellCenter, cellOrigin, pointsString } from './cubeProjection.js'

const ticks = Array.from({ length: SIZE + 1 }, (_, index) => index)
const grid = ticks.flatMap(a => ticks.flatMap(b => [
  [[0, a, b], [SIZE, a, b]],
  [[a, 0, b], [a, SIZE, b]],
  [[a, b, 0], [a, b, SIZE]]
]))

const top = { axis: 1, side: 1, vertices: [[0,1,0], [1,1,0], [1,1,1], [0,1,1]] }
const faces = [
  { axis: 0, side: 0, vertices: [[0,0,0], [0,1,0], [0,1,1], [0,0,1]] },
  { axis: 0, side: 1, vertices: [[1,0,0], [1,1,0], [1,1,1], [1,0,1]] },
  top,
  { axis: 2, side: 0, vertices: [[0,0,0], [1,0,0], [1,1,0], [0,1,0]] },
  { axis: 2, side: 1, vertices: [[0,0,1], [1,0,1], [1,1,1], [0,1,1]] }
]

const floor = Array.from({ length: 10 }, (_, index) => index - 3)
  .flatMap(a => [[[-3, -.07, a], [6, -.07, a]], [[a, -.07, -3], [a, -.07, 6]]])

function projectFace(index, face, project) {
  const origin = cellOrigin(index)
  return face.vertices.map(vertex => project(vertex.map((edge, axis) => origin[axis] + edge)))
}

// Orient the glyph along two edges of the projected face.
function glyphTransform([a, b, c, d]) {
  const u = [(b.x + c.x - a.x - d.x) / 2, (b.y + c.y - a.y - d.y) / 2]
  const v = [(c.x + d.x - a.x - b.x) / 2, (c.y + d.y - a.y - b.y) / 2]
  return `matrix(${u.join(' ')} ${v.join(' ')} ${(a.x + b.x + c.x + d.x) / 4} ${(a.y + b.y + c.y + d.y) / 4})`
}

export default function Cube({ game, project, camera, onCameraChange, level, aligned, selected, focused, locked, onSelect }) {
  const pointer = useRef(null)
  const [dragging, setDragging] = useState(false)
  const visibleSides = [Number(Math.sin(camera.yaw) >= 0), 1, Number(Math.cos(camera.yaw) >= 0)]
  const visibleFaces = faces.filter(face => face.side === visibleSides[face.axis])
  const pieces = game.board.flatMap((mark, index) => {
    const preview = index === selected && !mark
    if (!mark && !preview) return []
    return [{ center: project(cellCenter(index)), index, mark: mark ?? game.turn, preview }]
  }).sort((a, b) => a.center.depth - b.center.depth)

  function beginDrag(event) {
    if (!event.isPrimary || event.button !== 0) return
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, camera, moved: false, cell: event.target.closest('[data-cell]')?.dataset.cell }
  }

  function moveDrag(event) {
    const start = pointer.current
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!start.moved) {
      if (Math.hypot(dx, dy) < 6) return
      start.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
      setDragging(true)
    }
    onCameraChange({
      yaw: start.camera.yaw + dx * .012,
      pitch: Math.max(.45, Math.min(.95, start.camera.pitch + dy * .009))
    })
  }

  function endDrag(event) {
    if (pointer.current?.id !== event.pointerId) return
    pointer.current = null
    setDragging(false)
  }

  function selectFace(event, index) {
    const start = pointer.current
    if (event.isPrimary && start?.id === event.pointerId && !start.moved && start.cell === String(index) && !locked && game.board[index] === null) {
      onSelect(index)
    }
  }

  const inputCells = Array.from({ length: SIZE ** 2 }, (_, offset) =>
    indexOf(level, Math.floor(offset / SIZE), offset % SIZE))

  return (
    <svg className={`cube-art${dragging ? ' cube-dragging' : ''}`} aria-hidden="true"
      viewBox={`0 0 ${CUBE_WIDTH} ${CUBE_HEIGHT}`}
      onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={endDrag}
      onPointerCancel={endDrag} onLostPointerCapture={endDrag}
      onPointerLeave={event => { if (!pointer.current?.moved) endDrag(event) }}>
      <g className="cube-floor">
        {floor.map(([a, b], index) => <polyline key={index} points={pointsString([project(a), project(b)])} />)}
      </g>
      <g className="cube-wire">
        {grid.map(([a, b], index) => {
          const fixed = a.filter((value, axis) => value === b[axis])
          const outer = fixed.every(value => value === 0 || value === SIZE)
          const active = a[1] === level + 1 && b[1] === level + 1
          return <polyline key={index} className={active ? 'cube-level-edge' : outer ? 'cube-edge' : undefined}
            points={pointsString([project(a), project(b)])} />
        })}
      </g>
      {pieces.map(piece => (
        <g key={`${game.round}-${piece.index}`}
          className={`cube-piece cube-piece-${piece.mark}${piece.preview ? ' cube-preview' : ''}${piece.index === game.last ? ' cube-land' : ''}${aligned.has(piece.index) ? ' cube-aligned' : ''}`}>
          {visibleFaces.map(face => {
            const points = projectFace(piece.index, face, project)
            const glyph = piece.mark === 'X' ? 'M-.19 -.19L.19 .19M.19 -.19L-.19 .19'
              : 'M.23 0A.23 .23 0 1 1-.23 0A.23 .23 0 1 1 .23 0Z'
            return <g key={face.axis}>
              <polygon className={`cube-face cube-face-${face.axis}`} points={pointsString(points)} />
              {!piece.preview && <g className="cube-glyph" transform={glyphTransform(points)}>
                <path className="cube-glyph-outline" d={glyph} />
                <path d={glyph} />
              </g>}
            </g>
          })}
          {piece.index === game.last && <circle className="cube-impact" cx={piece.center.x} cy={piece.center.y} r="23" />}
        </g>
      ))}
      {game.lines.length > 0 && (
        <g key={game.round} className={`cube-finish${game.rule === 'misere' ? ' cube-finish-misere' : ''}`}>
          {game.lines.map(line => <polyline key={line.join('-')} pathLength="1"
            points={pointsString(line.map(index => project(cellCenter(index))))} />)}
        </g>
      )}
      <g>
        {inputCells.map(index => {
          const origin = cellOrigin(index)
          const hitFaces = visibleFaces.filter(face =>
            face.axis === 1 || origin[face.axis] === face.side * (SIZE - 1))
          const free = !locked && game.board[index] === null
          return <g key={index} data-cell={index}
            className={`cube-target${free ? ' cube-target-free' : ''}${index === focused ? ' cube-target-focus' : ''}`}
            onPointerUp={event => selectFace(event, index)}>
            {hitFaces.map(face => <polygon key={face.axis} data-axis={face.axis}
              points={pointsString(projectFace(index, face, project))} />)}
          </g>
        })}
      </g>
    </svg>
  )
}
