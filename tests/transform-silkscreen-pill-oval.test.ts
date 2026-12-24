import { expect, test } from "bun:test"
import {
  pcb_silkscreen_oval,
  pcb_silkscreen_pill,
  type PcbSilkscreenOval,
  type PcbSilkscreenPill,
  type Point,
} from "circuit-json"
import {
  applyToPoint,
  compose,
  identity,
  inverse,
  rotateDEG,
  scale,
  translate,
} from "transformation-matrix"
import { transformPCBElement, transformPCBElements } from "../index"

const getPillAxisPoints = (pill: PcbSilkscreenPill): Point[] => {
  const placement = compose(
    translate(pill.center.x, pill.center.y),
    rotateDEG(pill.ccw_rotation ?? 0),
  )
  return [
    applyToPoint(placement, { x: pill.width / 2, y: 0 }),
    applyToPoint(placement, { x: -pill.width / 2, y: 0 }),
    applyToPoint(placement, { x: 0, y: pill.height / 2 }),
    applyToPoint(placement, { x: 0, y: -pill.height / 2 }),
  ]
}

const getOvalAxisPoints = (oval: PcbSilkscreenOval): Point[] => {
  const placement = compose(
    translate(oval.center.x, oval.center.y),
    rotateDEG(oval.ccw_rotation ?? 0),
  )
  return [
    applyToPoint(placement, { x: oval.radius_x, y: 0 }),
    applyToPoint(placement, { x: -oval.radius_x, y: 0 }),
    applyToPoint(placement, { x: 0, y: oval.radius_y }),
    applyToPoint(placement, { x: 0, y: -oval.radius_y }),
  ]
}

const expectSamePointSet = (actual: Point[], expected: Point[]) => {
  expect(actual).toHaveLength(expected.length)
  for (const point of expected) {
    expect(
      actual.some(
        (candidate) =>
          Math.abs(candidate.x - point.x) < 1e-7 &&
          Math.abs(candidate.y - point.y) < 1e-7,
      ),
    ).toBe(true)
  }
}

test("transformPCBElements rotates pcb_silkscreen_pill and pcb_silkscreen_oval ccw_rotation", () => {
  const pill = pcb_silkscreen_pill.parse({
    type: "pcb_silkscreen_pill",
    pcb_silkscreen_pill_id: "sp1",
    pcb_component_id: "pc1",
    center: { x: 1, y: 0 },
    width: 4,
    height: 2,
    layer: "top",
    ccw_rotation: 30,
  })
  const oval = pcb_silkscreen_oval.parse({
    type: "pcb_silkscreen_oval",
    pcb_silkscreen_oval_id: "so1",
    pcb_component_id: "pc1",
    center: { x: 1, y: 0 },
    radius_x: 2,
    radius_y: 1,
    layer: "top",
    ccw_rotation: 30,
  })

  transformPCBElements([pill, oval], compose(translate(10, 20), rotateDEG(90)))

  expect(pill.center.x).toBeCloseTo(10, 6)
  expect(pill.center.y).toBeCloseTo(21, 6)
  expect(pill.ccw_rotation).toBeCloseTo(120, 6)
  expect(pill.width).toBe(4)
  expect(pill.height).toBe(2)

  expect(oval.center.x).toBeCloseTo(10, 6)
  expect(oval.center.y).toBeCloseTo(21, 6)
  expect(oval.ccw_rotation).toBeCloseTo(120, 6)
  expect(oval.radius_x).toBe(2)
  expect(oval.radius_y).toBe(1)
})

test("silkscreen pill and oval geometry follow rotations, reflections, and inverse transforms", () => {
  for (const initialRotation of [undefined, 30]) {
    for (const angle of [0, 35, 90, 180, 270]) {
      for (const reflection of [identity(), scale(-1, 1), scale(1, -1)]) {
        for (const placement of [
          compose(translate(8, -5), rotateDEG(angle), reflection),
          compose(translate(8, -5), reflection, rotateDEG(angle)),
        ]) {
          const basePill = pcb_silkscreen_pill.parse({
            type: "pcb_silkscreen_pill",
            pcb_silkscreen_pill_id: "sp1",
            pcb_component_id: "pc1",
            center: { x: 2, y: 3 },
            width: 4,
            height: 1.5,
            layer: "top",
            ...(initialRotation !== undefined
              ? { ccw_rotation: initialRotation }
              : {}),
          })
          const baseOval = pcb_silkscreen_oval.parse({
            type: "pcb_silkscreen_oval",
            pcb_silkscreen_oval_id: "so1",
            pcb_component_id: "pc1",
            center: { x: -1, y: 4 },
            radius_x: 2.5,
            radius_y: 1,
            layer: "bottom",
            ...(initialRotation !== undefined
              ? { ccw_rotation: initialRotation }
              : {}),
          })

          const pill = structuredClone(basePill)
          const oval = structuredClone(baseOval)

          transformPCBElement(pill, placement)
          transformPCBElement(oval, placement)

          expectSamePointSet(
            getPillAxisPoints(pill),
            getPillAxisPoints(basePill).map((pt) =>
              applyToPoint(placement, pt),
            ),
          )
          expectSamePointSet(
            getOvalAxisPoints(oval),
            getOvalAxisPoints(baseOval).map((pt) =>
              applyToPoint(placement, pt),
            ),
          )
          expect(pill.width).toBe(basePill.width)
          expect(pill.height).toBe(basePill.height)
          expect(oval.radius_x).toBe(baseOval.radius_x)
          expect(oval.radius_y).toBe(baseOval.radius_y)
          expect(pcb_silkscreen_pill.parse(pill)).toEqual(pill)
          expect(pcb_silkscreen_oval.parse(oval)).toEqual(oval)

          transformPCBElements([pill, oval], inverse(placement))

          expectSamePointSet(
            getPillAxisPoints(pill),
            getPillAxisPoints(basePill),
          )
          expectSamePointSet(
            getOvalAxisPoints(oval),
            getOvalAxisPoints(baseOval),
          )
        }
      }
    }
  }
})
