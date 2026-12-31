import { describe, expect, test } from "bun:test"
import type { PcbCopperPourBRep } from "circuit-json"
import { rotateDEG, scale, translate } from "transformation-matrix"
import { getPourPolygon, transformPCBElements } from "../index"
import { transformBrepShape } from "../lib/transform-brep-shape"

describe("transformBrepShape with omitted inner_rings", () => {
  test("normalizes omitted inner_rings to an empty array under transformBrepShape", () => {
    const transformed = transformBrepShape(
      {
        outer_ring: {
          vertices: [
            { x: 0, y: 0 },
            { x: 4, y: 0, bulge: 1 },
            { x: 4, y: 2 },
            { x: 0, y: 2 },
          ],
        },
      },
      translate(10, -5),
    )

    expect(transformed.inner_rings).toEqual([])
    expect(transformed.outer_ring.vertices).toEqual([
      { x: 10, y: -5 },
      { x: 14, y: -5, bulge: 1 },
      { x: 14, y: -3 },
      { x: 10, y: -3 },
    ])

    const reflected = transformBrepShape(
      {
        outer_ring: {
          vertices: [
            { x: 0, y: 0 },
            { x: 4, y: 0, bulge: 1 },
            { x: 4, y: 2 },
            { x: 0, y: 2 },
          ],
        },
      },
      scale(1, -1),
    )

    expect(reflected.inner_rings).toEqual([])
    expect(reflected.outer_ring.vertices).toEqual([
      { x: 0, y: -2 },
      { x: 4, y: -2, bulge: 1 },
      { x: 4, y: 0 },
      { x: 0, y: 0 },
    ])
  })

  test("transforms a BRep pcb_copper_pour when inner_rings is omitted", () => {
    const pour = {
      type: "pcb_copper_pour",
      pcb_copper_pour_id: "pcb_copper_pour_omitted_inner_rings",
      layer: "top",
      shape: "brep",
      brep_shape: {
        outer_ring: {
          vertices: [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
            { x: 10, y: 5 },
            { x: 0, y: 5 },
          ],
        },
      },
    } as unknown as PcbCopperPourBRep

    const transformedElements = transformPCBElements(
      [pour],
      rotateDEG(90),
    ) as PcbCopperPourBRep[]
    const transformedPour = transformedElements[0]!

    expect(transformedPour.brep_shape.inner_rings).toEqual([])
    expect(
      transformedPour.brep_shape.outer_ring.vertices.map((vertex) => ({
        x: Math.round(vertex.x),
        y: Math.round(vertex.y),
      })),
    ).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 10 },
      { x: -5, y: 10 },
      { x: -5, y: 0 },
    ])

    const polygon = getPourPolygon(transformedPour)
    expect(polygon.area()).toBeCloseTo(50)
    expect(polygon.vertices).toHaveLength(4)
  })
})
