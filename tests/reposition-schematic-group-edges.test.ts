import { expect, test } from "bun:test"
import type { AnyCircuitElement, SchematicTrace } from "circuit-json"
import { repositionSchematicGroupTo } from "../lib/reposition-schematic-group"

test("repositionSchematicGroupTo moves edge-based schematic_trace elements and junctions", () => {
  const circuitJson: AnyCircuitElement[] = [
    {
      type: "source_group",
      source_group_id: "g_parent",
    } as any,
    {
      type: "source_group",
      source_group_id: "g_child",
      parent_source_group_id: "g_parent",
    } as any,
    {
      type: "schematic_component",
      schematic_component_id: "sc1",
      source_component_id: "src1",
      source_group_id: "g_parent",
      center: { x: 0, y: 0 },
      size: { width: 2, height: 2 },
    } as any,
    {
      type: "schematic_port",
      schematic_port_id: "sp1",
      schematic_component_id: "sc1",
      center: { x: 1, y: 0 },
    } as any,
    {
      type: "schematic_component",
      schematic_component_id: "sc2",
      source_component_id: "src2",
      source_group_id: "g_child",
      center: { x: 6, y: 0 },
      size: { width: 2, height: 2 },
    } as any,
    {
      type: "schematic_port",
      schematic_port_id: "sp2",
      schematic_component_id: "sc2",
      center: { x: 5, y: 0 },
    } as any,
    {
      type: "schematic_trace",
      schematic_trace_id: "trace_edges",
      route: [],
      junctions: [{ x: 3, y: 0 }],
      edges: [
        {
          from: { x: 1, y: 0 },
          to: { x: 3, y: 0 },
          from_schematic_port_id: "sp1",
        },
        {
          from: { x: 3, y: 0 },
          to: { x: 5, y: 0 },
          to_schematic_port_id: "sp2",
        },
      ],
    } as any,
    {
      type: "schematic_component",
      schematic_component_id: "sc_other",
      source_component_id: "src_other",
      center: { x: 20, y: 20 },
      size: { width: 2, height: 2 },
    } as any,
    {
      type: "schematic_port",
      schematic_port_id: "sp_other",
      schematic_component_id: "sc_other",
      center: { x: 21, y: 20 },
    } as any,
    {
      type: "schematic_trace",
      schematic_trace_id: "trace_unrelated",
      route: [],
      junctions: [],
      edges: [
        {
          from: { x: 21, y: 20 },
          to: { x: 24, y: 20 },
          from_schematic_port_id: "sp_other",
        },
      ],
    } as any,
  ]

  // Current group bounds: x from -1 to 7 (center x=3), y from -1 to 1 (center y=0)
  repositionSchematicGroupTo(circuitJson, "g_parent", { x: 13, y: 10 })

  const groupTrace = circuitJson.find(
    (e): e is SchematicTrace =>
      e.type === "schematic_trace" && e.schematic_trace_id === "trace_edges",
  )!
  expect(groupTrace.edges[0]!.from).toEqual({ x: 11, y: 10 })
  expect(groupTrace.edges[0]!.to).toEqual({ x: 13, y: 10 })
  expect(groupTrace.edges[1]!.from).toEqual({ x: 13, y: 10 })
  expect(groupTrace.edges[1]!.to).toEqual({ x: 15, y: 10 })
  expect(groupTrace.junctions).toEqual([{ x: 13, y: 10 }])

  const unrelatedTrace = circuitJson.find(
    (e): e is SchematicTrace =>
      e.type === "schematic_trace" &&
      e.schematic_trace_id === "trace_unrelated",
  )!
  expect(unrelatedTrace.edges[0]!.from).toEqual({ x: 21, y: 20 })
  expect(unrelatedTrace.edges[0]!.to).toEqual({ x: 24, y: 20 })
})
