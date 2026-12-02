import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import {
  getPcbElementBounds,
  getPcbElementsWithinBounds,
} from "../lib/get-bounds-of-pcb-elements"

test("getPcbElementBounds uses tight pill bounds for rotated silkscreen, smtpad, and solder_paste pills", () => {
  const pillElements: AnyCircuitElement[] = [
    {
      type: "pcb_silkscreen_pill",
      pcb_silkscreen_pill_id: "silk_pill_45",
      pcb_component_id: "pc1",
      center: { x: 0, y: 0 },
      width: 4,
      height: 2,
      layer: "top",
      ccw_rotation: 45,
    },
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "smt_pill_45",
      shape: "rotated_pill",
      x: 1,
      y: -1,
      width: 4,
      height: 2,
      radius: 1,
      ccw_rotation: 45,
      layer: "top",
    },
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "paste_pill_45",
      shape: "rotated_pill",
      x: -2,
      y: 3,
      width: 2,
      height: 4,
      radius: 1,
      ccw_rotation: 45,
      layer: "top",
    },
  ]

  const expectedExtent = Math.SQRT1_2 + 1 // ~1.7071

  const silkBounds = getPcbElementBounds(pillElements[0]!)!
  expect(silkBounds.minX).toBeCloseTo(-expectedExtent, 6)
  expect(silkBounds.maxX).toBeCloseTo(expectedExtent, 6)
  expect(silkBounds.minY).toBeCloseTo(-expectedExtent, 6)
  expect(silkBounds.maxY).toBeCloseTo(expectedExtent, 6)

  const smtBounds = getPcbElementBounds(pillElements[1]!)!
  expect(smtBounds.minX).toBeCloseTo(1 - expectedExtent, 6)
  expect(smtBounds.maxX).toBeCloseTo(1 + expectedExtent, 6)
  expect(smtBounds.minY).toBeCloseTo(-1 - expectedExtent, 6)
  expect(smtBounds.maxY).toBeCloseTo(-1 + expectedExtent, 6)

  const pasteBounds = getPcbElementBounds(pillElements[2]!)!
  expect(pasteBounds.minX).toBeCloseTo(-2 - expectedExtent, 6)
  expect(pasteBounds.maxX).toBeCloseTo(-2 + expectedExtent, 6)
  expect(pasteBounds.minY).toBeCloseTo(3 - expectedExtent, 6)
  expect(pasteBounds.maxY).toBeCloseTo(3 + expectedExtent, 6)

  // Selecting outside the 1.707 pill tip but inside the old 2.121 rect box must not hit
  expect(
    getPcbElementsWithinBounds([pillElements[0]!], {
      minX: 1.85,
      minY: 1.85,
      maxX: 2.05,
      maxY: 2.05,
    }),
  ).toHaveLength(0)
})

test("getPcbElementBounds handles rotated_pill with explicit smaller corner radius", () => {
  const pad: AnyCircuitElement = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "smt_rounded_45",
    shape: "rotated_pill",
    x: 0,
    y: 0,
    width: 4,
    height: 2,
    radius: 0.5,
    ccw_rotation: 45,
    layer: "top",
  }

  // Minkowski sum of 3x1 rotated 45deg core rectangle + disk radius 0.5:
  // (1.5 + 0.5) * cos(45) + 0.5 = 2 * sqrt(2)/2 + 0.5 = sqrt(2) + 0.5
  const expectedExtent = Math.SQRT2 + 0.5
  const bounds = getPcbElementBounds(pad)!
  expect(bounds.minX).toBeCloseTo(-expectedExtent, 6)
  expect(bounds.maxX).toBeCloseTo(expectedExtent, 6)
  expect(bounds.minY).toBeCloseTo(-expectedExtent, 6)
  expect(bounds.maxY).toBeCloseTo(expectedExtent, 6)
})
