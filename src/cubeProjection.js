import { SIZE, coordinates } from './game.js'

export const CUBE_WIDTH = 540
export const CUBE_HEIGHT = 460
export const INITIAL_CAMERA = { yaw: .62, pitch: .57 }

export function cubeProjector({ yaw, pitch }) {
  const sinYaw = Math.sin(yaw)
  const cosYaw = Math.cos(yaw)
  const sinPitch = Math.sin(pitch)
  const cosPitch = Math.cos(pitch)

  return ([column, level, row]) => {
    const x = column - SIZE / 2
    const y = level - SIZE / 2
    const z = row - SIZE / 2
    const horizontal = x * cosYaw - z * sinYaw
    const forward = x * sinYaw + z * cosYaw
    const vertical = y * cosPitch - forward * sinPitch
    const depth = forward * cosPitch + y * sinPitch
    const scale = 84 / (1 - depth / 12)
    return {
      x: CUBE_WIDTH / 2 + horizontal * scale,
      y: CUBE_HEIGHT / 2 - vertical * scale,
      depth
    }
  }
}

export function cellOrigin(index) {
  const [level, row, column] = coordinates(index)
  return [column, level, row]
}

export function cellCenter(index) {
  return cellOrigin(index).map(value => value + .5)
}

export function pointsString(points) {
  return points.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
}
