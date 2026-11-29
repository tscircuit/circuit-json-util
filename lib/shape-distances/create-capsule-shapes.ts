import { EPSILON, rotatePoint, toRadians } from "./geometry"
import type { CopperShape } from "./types"

export const createCapsuleShapes = ({
  centerX,
  centerY,
  width,
  height,
  rotationDegrees,
}: {
  centerX: number
  centerY: number
  width: number
  height: number
  rotationDegrees: number
}): CopperShape[] => {
  if (width <= 0 || height <= 0) return []
  const radius = Math.min(width, height) / 2
  const spineLength = Math.abs(width - height)
  if (spineLength <= EPSILON) {
    return [{ kind: "circle", x: centerX, y: centerY, radius }]
  }
  const spineAngleDegrees = rotationDegrees + (height > width ? 90 : 0)
  const offset = rotatePoint(
    { x: spineLength / 2, y: 0 },
    toRadians(spineAngleDegrees),
  )
  return [
    {
      kind: "circle",
      x: centerX - offset.x,
      y: centerY - offset.y,
      radius,
    },
    {
      kind: "circle",
      x: centerX + offset.x,
      y: centerY + offset.y,
      radius,
    },
    {
      kind: "rect",
      centerX,
      centerY,
      width: spineLength,
      height: radius * 2,
      rotationDegrees: spineAngleDegrees,
    },
  ]
}
