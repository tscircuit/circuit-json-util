import { expect, test } from "bun:test"
import type { AnyCircuitElement, PcbGroup } from "circuit-json"
import { compose, rotateDEG, scale, translate } from "transformation-matrix"
import {
  repositionPcbGroupTo,
  transformPCBElement,
  transformPCBElements,
} from "../index"

const createPcbGroup = (overrides: Partial<PcbGroup> = {}): PcbGroup => ({
  type: "pcb_group",
  pcb_group_id: "pcb_group_1",
  source_group_id: "source_group_1",
  center: { x: 2, y: 3 },
  width: 6,
  height: 4,
  anchor_position: { x: -1, y: 1 },
  anchor_alignment: "bottom_left",
  outline: [
    { x: -1, y: 1 },
    { x: 5, y: 1 },
    { x: 5, y: 5 },
    { x: -1, y: 5 },
  ],
  pcb_component_ids: ["pc1"],
  ...overrides,
})

test("transformPCBElement translates pcb_group center, anchor_position, and outline", () => {
  const group = createPcbGroup()

  transformPCBElement(group, translate(10, -4))

  expect(group.center).toEqual({ x: 12, y: -1 })
  expect(group.anchor_position).toEqual({ x: 9, y: -3 })
  expect(group.outline).toEqual([
    { x: 9, y: -3 },
    { x: 15, y: -3 },
    { x: 15, y: 1 },
    { x: 9, y: 1 },
  ])
  expect(group.width).toBe(6)
  expect(group.height).toBe(4)
})

test("transformPCBElements rotates pcb_group geometry and swaps dimensions on odd quarter turns", () => {
  const group90 = createPcbGroup()
  const group180 = createPcbGroup({ pcb_group_id: "pcb_group_180" })
  const group45 = createPcbGroup({ pcb_group_id: "pcb_group_45" })
  const groupReflected = createPcbGroup({ pcb_group_id: "pcb_group_reflected" })

  transformPCBElements([group90], compose(translate(10, 20), rotateDEG(90)))
  expect(group90.center.x).toBeCloseTo(7)
  expect(group90.center.y).toBeCloseTo(22)
  expect(group90.anchor_position?.x).toBeCloseTo(9)
  expect(group90.anchor_position?.y).toBeCloseTo(19)
  expect(group90.outline?.[0]?.x).toBeCloseTo(9)
  expect(group90.outline?.[0]?.y).toBeCloseTo(19)
  expect(group90.outline?.[1]?.x).toBeCloseTo(9)
  expect(group90.outline?.[1]?.y).toBeCloseTo(25)
  expect(group90.width).toBe(4)
  expect(group90.height).toBe(6)

  transformPCBElements([group180], rotateDEG(180))
  expect(group180.center.x).toBeCloseTo(-2)
  expect(group180.center.y).toBeCloseTo(-3)
  expect(group180.width).toBe(6)
  expect(group180.height).toBe(4)

  transformPCBElements([group45], rotateDEG(45))
  expect(group45.width).toBe(6)
  expect(group45.height).toBe(4)

  transformPCBElements([groupReflected], compose(scale(-1, 1), rotateDEG(90)))
  expect(groupReflected.center.x).toBeCloseTo(3)
  expect(groupReflected.center.y).toBeCloseTo(2)
  expect(groupReflected.width).toBe(4)
  expect(groupReflected.height).toBe(6)
})

test("transformPCBElement preserves omitted optional fields on pcb_group", () => {
  const group = createPcbGroup({
    width: undefined,
    height: undefined,
    anchor_position: undefined,
    outline: undefined,
  })

  transformPCBElement(group, rotateDEG(90))

  expect(group.center.x).toBeCloseTo(-3)
  expect(group.center.y).toBeCloseTo(2)
  expect(group.width).toBeUndefined()
  expect(group.height).toBeUndefined()
  expect(group.anchor_position).toBeUndefined()
  expect(group.outline).toBeUndefined()
})

test("repositionPcbGroupTo keeps pcb_group metadata aligned across repeated moves and nested groups", () => {
  const circuitJson: AnyCircuitElement[] = [
    {
      type: "source_group",
      source_group_id: "g1",
      name: "G1",
    },
    {
      type: "source_group",
      source_group_id: "g2",
      parent_source_group_id: "g1",
      name: "G2",
    },
    createPcbGroup({
      pcb_group_id: "pg1",
      source_group_id: "g1",
      center: { x: 0, y: 0 },
      width: 6,
      height: 4,
      anchor_position: { x: -3, y: -2 },
      outline: [
        { x: -3, y: -2 },
        { x: 3, y: -2 },
        { x: 3, y: 2 },
        { x: -3, y: 2 },
      ],
      pcb_component_ids: ["pc1"],
    }),
    createPcbGroup({
      pcb_group_id: "pg2",
      source_group_id: "g2",
      center: { x: 1, y: 0 },
      width: 2,
      height: 2,
      anchor_position: { x: 1, y: 0 },
      outline: undefined,
      pcb_component_ids: ["pc2"],
    }),
    {
      type: "pcb_component",
      pcb_component_id: "pc1",
      source_component_id: "sc1",
      source_group_id: "g1",
      pcb_group_id: "pg1",
      center: { x: -1, y: 0 },
      layer: "top",
      rotation: 0,
      width: 2,
      height: 2,
      obstructs_within_bounds: true,
    } as AnyCircuitElement,
    {
      type: "pcb_component",
      pcb_component_id: "pc2",
      source_component_id: "sc2",
      source_group_id: "g2",
      pcb_group_id: "pg2",
      center: { x: 1, y: 0 },
      layer: "top",
      rotation: 0,
      width: 2,
      height: 2,
      obstructs_within_bounds: true,
    } as AnyCircuitElement,
  ]

  repositionPcbGroupTo(circuitJson, "g1", { x: 20, y: 15 })

  const pg1 = circuitJson.find(
    (e) => e.type === "pcb_group" && e.pcb_group_id === "pg1",
  ) as PcbGroup
  const pg2 = circuitJson.find(
    (e) => e.type === "pcb_group" && e.pcb_group_id === "pg2",
  ) as PcbGroup
  const pc1 = circuitJson.find(
    (e) => e.type === "pcb_component" && e.pcb_component_id === "pc1",
  ) as any
  const pc2 = circuitJson.find(
    (e) => e.type === "pcb_component" && e.pcb_component_id === "pc2",
  ) as any

  expect(pg1.center).toEqual({ x: 20, y: 15 })
  expect(pg1.anchor_position).toEqual({ x: 17, y: 13 })
  expect(pg1.outline).toEqual([
    { x: 17, y: 13 },
    { x: 23, y: 13 },
    { x: 23, y: 17 },
    { x: 17, y: 17 },
  ])
  expect(pg2.center).toEqual({ x: 21, y: 15 })
  expect(pg2.anchor_position).toEqual({ x: 21, y: 15 })
  expect(pc1.center).toEqual({ x: 19, y: 15 })
  expect(pc2.center).toEqual({ x: 21, y: 15 })

  // Repositioning a second time should compute the updated group center rather
  // than being skewed by stale pcb_group bounds left at the original origin.
  repositionPcbGroupTo(circuitJson, "g1", { x: 40, y: 30 })

  expect(pg1.center).toEqual({ x: 40, y: 30 })
  expect(pg1.anchor_position).toEqual({ x: 37, y: 28 })
  expect(pg2.center).toEqual({ x: 41, y: 30 })
  expect(pc1.center).toEqual({ x: 39, y: 30 })
  expect(pc2.center).toEqual({ x: 41, y: 30 })
})
