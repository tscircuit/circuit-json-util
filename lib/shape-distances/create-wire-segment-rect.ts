import type { Point, Rect } from "./types"

export const createWireSegmentRect = ({
  start,
  end,
  width,
}: {
  start: Point
  end: Point
  width: number
}): Rect => ({
  kind: "rect",
  centerX: (start.x + end.x) / 2,
  centerY: (start.y + end.y) / 2,
  width: Math.hypot(end.x - start.x, end.y - start.y),
  height: width,
  rotationDegrees:
    (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI,
})
