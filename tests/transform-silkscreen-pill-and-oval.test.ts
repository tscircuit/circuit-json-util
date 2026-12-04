import { expect, test } from "bun:test"
import type { PcbSilkscreenPill, PcbSilkscreenOval } from "circuit-json"
import { compose, rotateDEG, scale, translate } from "transformation-matrix"
import { transformPCBElements } from "../index"

const shapes: (PcbSilkscreenPill | PcbSilkscreenOval)[] = [
  {
    type: "pcb_silkscreen_pill",
    pcb_silkscreen_pill_id: "pill",
    pcb_component_id: "component",
    center: { x: 1, y: 0 },
    width: 4,
    height: 2,
    layer: "top",
  },
  {
    type: "pcb_silkscreen_oval",
    pcb_silkscreen_oval_id: "oval",
    pcb_component_id: "component",
    center: { x: 1, y: 0 },
    radius_x: 2,
    radius_y: 1,
    layer: "top",
  },
]

for (const shape of shapes) {
  test(`${shape.type} follows rotation and reflection of a placement`, () => {
    const placed = { ...shape }
    transformPCBElements([placed], compose(translate(5, 2), rotateDEG(90)))
    expect(placed.center.x).toBeCloseTo(5)
    expect(placed.center.y).toBeCloseTo(3)
    expect(placed.ccw_rotation).toBeCloseTo(90)

    const tilted = { ...shape, ccw_rotation: 30 }
    transformPCBElements([tilted], rotateDEG(90))
    expect(tilted.ccw_rotation).toBeCloseTo(120)
    transformPCBElements([tilted], scale(1, -1))
    // The major axis is undirected, so -120 and 60 describe the same shape.
    expect(((tilted.ccw_rotation % 180) + 180) % 180).toBeCloseTo(60)
  })
}
