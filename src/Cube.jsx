import { SIZE, coordinates } from './game.js'
import { CUBE_WIDTH, CUBE_HEIGHT, cellCenter, pointsString } from './cubeProjection.js'

const ticks = Array.from({ length: SIZE + 1 }, (_, index) => index)
const grid = ticks.flatMap(a => ticks.flatMap(b => [
  [[0, a, b], [SIZE, a, b]],
  [[a, 0, b], [a, SIZE, b]],
  [[a, b, 0], [a, b, SIZE]]
]))

const faces = [
  { axis: 0, side: 0, vertices: [[0,0,0], [0,1,0], [0,1,1], [0,0,1]] },
  { axis: 0, side: 1, vertices: [[1,0,0], [1,1,0], [1,1,1], [1,0,1]] },
  { axis: 1, side: 1, vertices: [[0,1,0], [1,1,0], [1,1,1], [0,1,1]] },
  { axis: 2, side: 0, vertices: [[0,0,0], [1,0,0], [1,1,0], [0,1,0]] },
  { axis: 2, side: 1, vertices: [[0,0,1], [1,0,1], [1,1,1], [0,1,1]] }
]

const floor = Array.from({ length: 10 }, (_, index) => index - 3)
  .flatMap(a => [[[-3, -.07, a], [6, -.07, a]], [[a, -.07, -3], [a, -.07, 6]]])

export default function Cube({ game, project, angle, level, aligned, selected }) {
  const selectedPlane = [[0, level + .5, 0], [SIZE, level + .5, 0],
    [SIZE, level + .5, SIZE], [0, level + .5, SIZE]]

  const pieces = game.board.flatMap((mark, index) => {
    const preview = index === selected && !mark
    if (!mark && !preview) return []
    const [height, row, column] = coordinates(index)
    const origin = [column, height, row]
    const center = project(cellCenter(index))
    const visibleFaces = faces.filter(face => face.axis === 1 || face.side === (face.axis === 0
      ? Number(angle < 2)
      : Number(angle === 0 || angle === 3)))
    return [{ center, index, mark: mark ?? game.turn, height, preview, faces: visibleFaces.map(face => ({
      axis: face.axis,
      points: pointsString(face.vertices.map(vertex => project(vertex.map((edge, axis) => origin[axis] + edge))))
    })) }]
  }).sort((a, b) => a.center.depth - b.center.depth)

  return (
    <svg className="cube-art" aria-hidden="true" viewBox={`0 0 ${CUBE_WIDTH} ${CUBE_HEIGHT}`}>
      <g className="cube-floor">
        {floor.map(([a, b], index) => <polyline key={index} points={pointsString([project(a), project(b)])} />)}
      </g>
      <polygon className="cube-plane" points={pointsString(selectedPlane.map(project))} />
      <g className="cube-wire">
        {grid.map(([a, b], index) => {
          const fixed = a.filter((value, axis) => value === b[axis])
          const outer = fixed.every(value => value === 0 || value === SIZE)
          return <polyline key={index} className={outer ? 'cube-edge' : undefined}
            points={pointsString([project(a), project(b)])} />
        })}
      </g>
      {pieces.map(piece => (
        <g key={`${game.round}-${piece.index}`}
          className={`cube-piece cube-piece-${piece.mark}${piece.preview ? ' cube-preview' : ''}${piece.index === game.last ? ' cube-land' : ''}${aligned.has(piece.index) ? ' cube-aligned' : ''}`}>
          {piece.faces.map(face => <polygon key={face.axis} className={`cube-face cube-face-${face.axis}`} points={face.points} />)}
          {piece.index === game.last && <circle className="cube-impact" cx={piece.center.x} cy={piece.center.y} r="23" />}
        </g>
      ))}
      {game.lines.length > 0 && (
        <g key={game.round} className={`cube-finish${game.rule === 'misere' ? ' cube-finish-misere' : ''}`}>
          {game.lines.map(line => <polyline key={line.join('-')} pathLength="1"
            points={pointsString(line.map(index => project(cellCenter(index))))} />)}
        </g>
      )}
      <g className="cube-glyphs">
        {pieces.filter(piece => piece.height !== level && !piece.preview).map(({ index, mark, center }) =>
          <text key={index} x={center.x} y={center.y}>{mark}</text>)}
      </g>
    </svg>
  )
}
