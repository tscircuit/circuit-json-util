import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { cju } from "../index"
import { computeClearanceBetweenElements } from "../lib/compute-clearance-between-elements"
import { computeGapBetweenCopper } from "../lib/compute-gap-between-copper"

test("computes copper gap and clearance for rotated_rect, pill, and polygon-pad shapes", () => {
  const circuit: AnyCircuitElement[] = [
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "rot_rect_1",
      shape: "rotated_rect",
      x: 0,
      y: 0,
      width: 4,
      height: 1,
      ccw_rotation: 90,
      layer: "top",
    },
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "probe_circle",
      shape: "circle",
      x: 2,
      y: 0,
      radius: 0.5,
      layer: "top",
    },
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "rot_pill_1",
      shape: "rotated_pill",
      x: 2,
      y: -3.5,
      width: 4,
      height: 2,
      radius: 1,
      ccw_rotation: 90,
      layer: "top",
    },
    {
      type: "pcb_plated_hole",
      pcb_plated_hole_id: "poly_hole_1",
      shape: "hole_with_polygon_pad",
      hole_shape: "circle",
      hole_diameter: 0.6,
      hole_offset_x: 0,
      hole_offset_y: 0,
      x: 5,
      y: 0,
      ccw_rotation: 90,
      layers: ["top", "bottom"],
      pad_outline: [
        { x: -0.5, y: -2 },
        { x: 0.5, y: -2 },
        { x: 0.5, y: 2 },
        { x: -0.5, y: 2 },
      ],
    },
  ]

  const db = cju(circuit)
  const rotatedRect = db.pcb_smtpad.get("rot_rect_1")
  const probeCircle = db.pcb_smtpad.get("probe_circle")
  const rotatedPill = db.pcb_smtpad.get("rot_pill_1")
  const polygonHole = db.pcb_plated_hole.get("poly_hole_1")
  if (!rotatedRect || !probeCircle || !rotatedPill || !polygonHole) {
    throw new Error("Expected indexed PCB copper elements")
  }

  expect(computeGapBetweenCopper(rotatedRect, probeCircle)).toBeCloseTo(1, 8)
  expect(computeGapBetweenCopper(rotatedPill, probeCircle)).toBeCloseTo(1, 8)
  expect(computeGapBetweenCopper(polygonHole, probeCircle)).toBeCloseTo(0.5, 8)
  expect(computeClearanceBetweenElements(polygonHole, probeCircle)).toBeCloseTo(
    0.5,
    8,
  )
})
