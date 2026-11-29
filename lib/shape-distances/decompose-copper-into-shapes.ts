import type { AnyCircuitElement } from "circuit-json"
import { createCapsuleShapes } from "./create-capsule-shapes"
import { createWireSegmentRect } from "./create-wire-segment-rect"
import { EPSILON, rotatePoint, toRadians } from "./geometry"
import type { CopperShape, Point } from "./types"

export const decomposeCopperIntoShapes = (
  element: AnyCircuitElement,
): CopperShape[] => {
  const elm: any = element
  const shapes: CopperShape[] = []

  if (elm.type === "pcb_smtpad") {
    if (elm.shape === "circle" && Number.isFinite(elm.radius)) {
      shapes.push({ kind: "circle", x: elm.x, y: elm.y, radius: elm.radius })
    }

    if (
      (elm.shape === "rect" || elm.shape === "rotated_rect") &&
      Number.isFinite(elm.width) &&
      Number.isFinite(elm.height)
    ) {
      shapes.push({
        kind: "rect",
        centerX: elm.x,
        centerY: elm.y,
        width: elm.width,
        height: elm.height,
        rotationDegrees: Number.isFinite(elm.ccw_rotation)
          ? elm.ccw_rotation
          : 0,
      })
    }

    if (
      (elm.shape === "pill" || elm.shape === "rotated_pill") &&
      Number.isFinite(elm.width) &&
      Number.isFinite(elm.height) &&
      Number.isFinite(elm.x) &&
      Number.isFinite(elm.y)
    ) {
      shapes.push(
        ...createCapsuleShapes({
          centerX: elm.x,
          centerY: elm.y,
          width: elm.width,
          height: elm.height,
          rotationDegrees: Number.isFinite(elm.ccw_rotation)
            ? elm.ccw_rotation
            : 0,
        }),
      )
    }

    if (elm.shape === "polygon" && Array.isArray(elm.points)) {
      const points = elm.points.filter(
        (point: any): point is Point =>
          Number.isFinite(point?.x) && Number.isFinite(point?.y),
      )

      if (points.length >= 3) {
        shapes.push({ kind: "polygon", points })
      }
    }

    return shapes
  }

  if (elm.type === "pcb_trace" && Array.isArray(elm.route)) {
    for (let i = 0; i < elm.route.length - 1; i += 1) {
      const start = elm.route[i]
      const end = elm.route[i + 1]

      if (
        !start ||
        !end ||
        start.route_type !== "wire" ||
        end.route_type !== "wire" ||
        !Number.isFinite(start.x) ||
        !Number.isFinite(start.y) ||
        !Number.isFinite(end.x) ||
        !Number.isFinite(end.y)
      ) {
        continue
      }

      const width = Number.isFinite(start.width) ? Math.max(0, start.width) : 0
      const radius = width / 2

      shapes.push({ kind: "circle", x: start.x, y: start.y, radius })
      shapes.push({ kind: "circle", x: end.x, y: end.y, radius })

      if (Math.hypot(end.x - start.x, end.y - start.y) > EPSILON) {
        shapes.push(createWireSegmentRect({ start, end, width }))
      }
    }

    return shapes
  }

  if (elm.type === "pcb_via" && Number.isFinite(elm.outer_diameter)) {
    shapes.push({
      kind: "circle",
      x: elm.x,
      y: elm.y,
      radius: elm.outer_diameter / 2,
    })

    return shapes
  }

  if (elm.type === "pcb_plated_hole") {
    if (Number.isFinite(elm.outer_diameter)) {
      shapes.push({
        kind: "circle",
        x: elm.x,
        y: elm.y,
        radius: elm.outer_diameter / 2,
      })
    }

    if (
      Number.isFinite(elm.rect_pad_width) &&
      Number.isFinite(elm.rect_pad_height)
    ) {
      shapes.push({
        kind: "rect",
        centerX: elm.x,
        centerY: elm.y,
        width: elm.rect_pad_width,
        height: elm.rect_pad_height,
        rotationDegrees: Number.isFinite(elm.rect_ccw_rotation)
          ? elm.rect_ccw_rotation
          : 0,
      })
    }

    if (Number.isFinite(elm.outer_width) && Number.isFinite(elm.outer_height)) {
      const rotationDegrees = Number.isFinite(elm.ccw_rotation)
        ? elm.ccw_rotation
        : 0
      if (elm.shape === "pill") {
        shapes.push(
          ...createCapsuleShapes({
            centerX: elm.x,
            centerY: elm.y,
            width: elm.outer_width,
            height: elm.outer_height,
            rotationDegrees,
          }),
        )
      } else {
        shapes.push({
          kind: "rect",
          centerX: elm.x,
          centerY: elm.y,
          width: elm.outer_width,
          height: elm.outer_height,
          rotationDegrees,
        })
      }
    }

    if (
      Array.isArray(elm.pad_outline) &&
      Number.isFinite(elm.x) &&
      Number.isFinite(elm.y)
    ) {
      const rotationRadians = toRadians(
        Number.isFinite(elm.ccw_rotation) ? elm.ccw_rotation : 0,
      )
      const outlinePoints: Point[] = []
      for (const vertex of elm.pad_outline) {
        if (Number.isFinite(vertex?.x) && Number.isFinite(vertex?.y)) {
          const rotated = rotatePoint(
            { x: vertex.x, y: vertex.y },
            rotationRadians,
          )
          outlinePoints.push({
            x: elm.x + rotated.x,
            y: elm.y + rotated.y,
          })
        }
      }
      if (outlinePoints.length >= 3) {
        shapes.push({ kind: "polygon", points: outlinePoints })
      }
    }

    return shapes
  }

  return shapes
}
