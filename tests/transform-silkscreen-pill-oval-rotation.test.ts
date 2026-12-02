import { expect, test } from "bun:test"
import { rotateDEG } from "transformation-matrix"
import { transformPCBElements } from "../lib/transform-soup-elements"

// pcb_silkscreen_pill and pcb_silkscreen_oval carry an optional ccw_rotation,
// but transformPCBElements only moved their center. A rotated placement left
// the silkscreen shape at its old angle, unlike pcb_courtyard_rect, which
// composes its rotation with the transform.
test("composes ccw_rotation for silkscreen pill and oval", () => {
  const elements: any[] = [
    {
      type: "pcb_silkscreen_pill",
      pcb_silkscreen_pill_id: "sp1",
      pcb_component_id: "pc1",
      center: { x: 1, y: 0 },
      width: 4,
      height: 2,
      layer: "top",
      ccw_rotation: 30,
    },
    {
      type: "pcb_silkscreen_oval",
      pcb_silkscreen_oval_id: "so1",
      pcb_component_id: "pc1",
      center: { x: 1, y: 0 },
      radius_x: 2,
      radius_y: 1,
      layer: "top",
      ccw_rotation: 30,
    },
    {
      type: "pcb_courtyard_rect",
      pcb_courtyard_rect_id: "cr1",
      pcb_component_id: "pc1",
      center: { x: 1, y: 0 },
      width: 4,
      height: 2,
      layer: "top",
      ccw_rotation: 30,
    },
  ]

  transformPCBElements(elements, rotateDEG(90))

  for (const element of elements) {
    expect(element.center.x).toBeCloseTo(0, 6)
    expect(element.center.y).toBeCloseTo(1, 6)
    expect(element.ccw_rotation).toBeCloseTo(120, 6)
  }
})

test("gives an unrotated pill and oval the transform rotation", () => {
  const elements: any[] = [
    {
      type: "pcb_silkscreen_pill",
      pcb_silkscreen_pill_id: "sp1",
      pcb_component_id: "pc1",
      center: { x: 0, y: 0 },
      width: 4,
      height: 2,
      layer: "top",
    },
    {
      type: "pcb_silkscreen_oval",
      pcb_silkscreen_oval_id: "so1",
      pcb_component_id: "pc1",
      center: { x: 0, y: 0 },
      radius_x: 2,
      radius_y: 1,
      layer: "top",
    },
  ]

  transformPCBElements(elements, rotateDEG(90))

  for (const element of elements) {
    expect(element.ccw_rotation).toBeCloseTo(90, 6)
  }
})
