import { expect, test } from "bun:test"
import { type AnyCircuitElement, pcb_hole } from "circuit-json"
import { computeClearanceBetweenElements } from "../lib/compute-clearance-between-elements"
import { computeGapBetweenCopper } from "../lib/compute-gap-between-copper"

test("computeClearanceBetweenElements includes pcb_hole geometry", () => {
  const hole = {
    type: "pcb_hole",
    pcb_hole_id: "h1",
    hole_shape: "circle",
    hole_diameter: 2,
    x: 0,
    y: 0,
  } satisfies AnyCircuitElement

  const smtPad = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "p1",
    shape: "circle",
    radius: 1,
    x: 4,
    y: 0,
    layer: "top",
  } satisfies AnyCircuitElement

  expect(computeClearanceBetweenElements(hole, smtPad)).toBeCloseTo(2)
})

test("computeClearanceBetweenElements includes pcb_keepout geometry", () => {
  const keepout = {
    type: "pcb_keepout",
    pcb_keepout_id: "k1",
    shape: "rect",
    center: { x: 0, y: 0 },
    width: 2,
    height: 2,
    ccw_rotation: 0,
    layers: ["top"],
  } as AnyCircuitElement

  const via = {
    type: "pcb_via",
    pcb_via_id: "v1",
    x: 4,
    y: 0,
    hole_diameter: 0.3,
    outer_diameter: 1,
    layers: ["top", "bottom"],
  } satisfies AnyCircuitElement

  expect(computeClearanceBetweenElements(keepout, via)).toBeCloseTo(2.5)
})

test("computeClearanceBetweenElements still works for copper trace decomposition", () => {
  const trace = {
    type: "pcb_trace",
    pcb_trace_id: "t1",
    route: [
      { route_type: "wire", x: 0, y: 0, width: 1, layer: "top" },
      { route_type: "wire", x: 10, y: 0, width: 1, layer: "top" },
    ],
  } satisfies AnyCircuitElement

  const circlePad = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "p2",
    shape: "circle",
    x: 5,
    y: 2,
    radius: 1,
    layer: "top",
  } satisfies AnyCircuitElement

  expect(computeClearanceBetweenElements(trace, circlePad)).toBeCloseTo(0.5)
})

const slot = {
  type: "pcb_hole",
  pcb_hole_id: "slot",
  hole_shape: "pill",
  x: 10,
  y: 15,
  hole_width: 6,
  hole_height: 2,
} satisfies AnyCircuitElement

const padAt = (x: number, y: number) =>
  ({
    type: "pcb_smtpad",
    pcb_smtpad_id: "pad",
    shape: "circle",
    layer: "top",
    x,
    y,
    radius: 0.5,
  }) satisfies AnyCircuitElement

test("non-plated slots contribute to clearance but not to copper gaps", () => {
  const hole = pcb_hole.parse(slot)
  const pad = padAt(10, 16.75)
  expect(computeClearanceBetweenElements(hole, pad)).toBeCloseTo(0.25)
  expect(computeClearanceBetweenElements(padAt(10, 16.25), hole)).toBe(0)
  expect(computeGapBetweenCopper(hole, pad)).toBe(Number.POSITIVE_INFINITY)

  // A pad at a corner of the bounding box still clears the round end.
  const cornerPad = { ...padAt(13, 16), radius: 0.25 }
  expect(computeClearanceBetweenElements(hole, cornerPad)).toBeCloseTo(
    Math.SQRT2 - 1.25,
  )
})

test("slot clearance follows the rotated long axis of a vertical slot", () => {
  const hole = pcb_hole.parse({
    ...slot,
    hole_shape: "rotated_pill",
    hole_width: 2,
    hole_height: 6,
    ccw_rotation: 45,
  })
  const offset = 2 * Math.SQRT2
  const pad = padAt(slot.x - offset, slot.y + offset)
  expect(computeClearanceBetweenElements(hole, pad)).toBeCloseTo(0.5)
  expect(computeClearanceBetweenElements(pad, hole)).toBeCloseTo(0.5)
})

test("a slot with equal dimensions has circular clearance", () => {
  const hole = pcb_hole.parse({ ...slot, hole_width: 2 })
  expect(computeClearanceBetweenElements(hole, padAt(12, 15))).toBeCloseTo(0.5)
})
