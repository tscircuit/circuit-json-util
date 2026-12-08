import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { cju, cjuIndexed } from "../index"

const createChildBeforeParentSoup = (): AnyCircuitElement[] => [
  {
    type: "source_port",
    source_port_id: "sp_0",
    source_component_id: "sc_0",
    name: "pin1",
  },
  {
    type: "source_component",
    source_component_id: "sc_0",
    name: "R1",
    ftype: "simple_resistor",
    resistance: 1000,
  },
]

test("cju.delete only removes elements matching the target component type", () => {
  const soup = createChildBeforeParentSoup()
  cju(soup).source_component.delete("sc_0")

  expect(soup).toHaveLength(1)
  expect(soup[0]?.type).toBe("source_port")
  expect((soup[0] as any)?.source_port_id).toBe("sp_0")
})

test("cjuIndexed.delete only removes elements matching the target component type without indexes", () => {
  const soup = createChildBeforeParentSoup()
  cjuIndexed(soup, { indexConfig: {} }).source_component.delete("sc_0")

  expect(soup).toHaveLength(1)
  expect(soup[0]?.type).toBe("source_port")
  expect((soup[0] as any)?.source_port_id).toBe("sp_0")
})

test("cjuIndexed.getUsing resolves joined elements when byRelation index is enabled", () => {
  const soup: AnyCircuitElement[] = [
    {
      type: "source_component",
      source_component_id: "sc_1",
      name: "R1",
      ftype: "simple_resistor",
      resistance: 1000,
    },
    {
      type: "pcb_component",
      pcb_component_id: "pc_1",
      source_component_id: "sc_1",
      center: { x: 0, y: 0 },
      width: 2,
      height: 1,
      rotation: 0,
      layer: "top",
      obstructs_within_bounds: false,
    },
    {
      type: "pcb_port",
      pcb_port_id: "pp_1",
      pcb_component_id: "pc_1",
      source_port_id: "sp_1",
      x: 0,
      y: 0,
      layers: ["top"],
    },
  ]

  const expected = cju(soup).source_component.getUsing({
    pcb_component_id: "pc_1",
  })
  expect(expected?.source_component_id).toBe("sc_1")

  for (const indexConfig of [
    { byRelation: true },
    { byRelation: true, byId: true },
    { byRelation: true, byType: true },
    { byId: true },
    { byType: true },
  ]) {
    const actual = cjuIndexed(soup, { indexConfig }).source_component.getUsing({
      pcb_component_id: "pc_1",
    })
    expect(actual).toEqual(expected)
  }
})
