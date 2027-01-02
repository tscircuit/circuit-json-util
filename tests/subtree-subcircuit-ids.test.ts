import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { cju, cjuIndexed } from "../index"
import { buildSubtree } from "../lib/subtree"

const makeCircuit = (): AnyCircuitElement[] => [
  {
    type: "source_group",
    source_group_id: "g1",
    subcircuit_id: "sub1",
  } as unknown as AnyCircuitElement,
  {
    type: "source_group",
    source_group_id: "g1_child",
    parent_source_group_id: "g1",
    subcircuit_id: "sub1_child",
  } as unknown as AnyCircuitElement,
  {
    type: "source_component",
    source_component_id: "sc1",
    name: "R1",
    ftype: "simple_resistor",
    resistance: 1000,
    subcircuit_id: "sub1",
  } as unknown as AnyCircuitElement,
  {
    type: "source_component",
    source_component_id: "sc1_child",
    name: "R1_CHILD",
    ftype: "simple_resistor",
    resistance: 1000,
    subcircuit_id: "sub1_child",
  } as unknown as AnyCircuitElement,
  {
    type: "source_component",
    source_component_id: "sc2",
    name: "R2",
    ftype: "simple_resistor",
    resistance: 2000,
    subcircuit_id: "sub2",
  } as unknown as AnyCircuitElement,
  {
    type: "source_component",
    source_component_id: "sc3",
    name: "R3",
    ftype: "simple_resistor",
    resistance: 3000,
    subcircuit_id: "sub3",
  } as unknown as AnyCircuitElement,
]

test("buildSubtree filters by subcircuit_ids without subcircuit_id", () => {
  const soup = makeCircuit()

  const result = buildSubtree(soup, { subcircuit_ids: ["sub2"] })
  expect(result.map((e: any) => e.source_component_id).filter(Boolean)).toEqual(
    ["sc2"],
  )

  const st = cju(soup).subtree({ subcircuit_ids: ["sub2"] })
  expect(st.source_component.get("sc2")).toBeTruthy()
  expect(st.source_component.get("sc1")).toBeNull()
  expect(st.source_component.get("sc3")).toBeNull()

  const stIndexed = cjuIndexed(soup).subtree({ subcircuit_ids: ["sub2"] })
  expect(stIndexed.source_component.get("sc2")).toBeTruthy()
  expect(stIndexed.source_component.get("sc1")).toBeNull()
  expect(stIndexed.source_component.get("sc3")).toBeNull()
})

test("buildSubtree with subcircuit_ids includes nested child subcircuits and excludes unrelated ones", () => {
  const soup = makeCircuit()

  const result = buildSubtree(soup, { subcircuit_ids: ["sub1", "sub2"] })
  const componentIds = result
    .map((e: any) => e.source_component_id)
    .filter(Boolean)

  expect(componentIds).toEqual(["sc1", "sc1_child", "sc2"])
})

test("buildSubtree with empty subcircuit_ids returns empty array", () => {
  const soup = makeCircuit()

  expect(buildSubtree(soup, { subcircuit_ids: [] })).toEqual([])
})
