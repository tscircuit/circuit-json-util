import type { AnyCircuitElement } from "circuit-json"
import { expect, test } from "bun:test"
import { repositionSchematicComponentTo } from "../lib/reposition-schematic-component"

test("repositionSchematicComponentTo moves edge-based schematic_trace elements without touching unrelated traces", () => {
  const soup: AnyCircuitElement[] = [
    {
      type: "schematic_component",
      schematic_component_id: "sc1",
      source_component_id: "src1",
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
      type: "schematic_port",
      schematic_port_id: "sp2",
      schematic_component_id: "sc1",
      center: { x: -1, y: 0 },
    } as any,
    {
      type: "schematic_trace",
      schematic_trace_id: "trace_from_edge",
      edges: [
        {
          from: { x: 1, y: 0 },
          to: { x: 4, y: 0 },
          from_schematic_port_id: "sp1",
        },
        {
          from: { x: 4, y: 0 },
          to: { x: 4, y: 3 },
          to_schematic_port_id: "sp_remote_1",
        },
      ],
      junctions: [{ x: 4, y: 0 }],
    },
    {
      type: "schematic_trace",
      schematic_trace_id: "trace_to_edge",
      edges: [
        {
          from: { x: -5, y: 2 },
          to: { x: -1, y: 0 },
          to_schematic_port_id: "sp2",
        },
      ],
      junctions: [],
    },
    {
      type: "schematic_trace",
      schematic_trace_id: "trace_unrelated",
      edges: [
        {
          from: { x: -10, y: -10 },
          to: { x: -8, y: -10 },
          from_schematic_port_id: "sp_remote_1",
        },
      ],
      junctions: [{ x: -8, y: -10 }],
    },
  ]

  repositionSchematicComponentTo(soup, "sc1", { x: 10, y: 5 })

  const traceFrom = soup.find(
    (e) =>
      e.type === "schematic_trace" &&
      e.schematic_trace_id === "trace_from_edge",
  ) as any
  const traceTo = soup.find(
    (e) =>
      e.type === "schematic_trace" && e.schematic_trace_id === "trace_to_edge",
  ) as any
  const traceUnrelated = soup.find(
    (e) =>
      e.type === "schematic_trace" &&
      e.schematic_trace_id === "trace_unrelated",
  ) as any

  expect(traceFrom.edges[0].from).toEqual({ x: 11, y: 5 })
  expect(traceFrom.edges[0].to).toEqual({ x: 14, y: 5 })
  expect(traceFrom.edges[1].to).toEqual({ x: 14, y: 8 })
  expect(traceFrom.junctions).toEqual([{ x: 14, y: 5 }])

  expect(traceTo.edges[0].from).toEqual({ x: 5, y: 7 })
  expect(traceTo.edges[0].to).toEqual({ x: 9, y: 5 })

  expect(traceUnrelated.edges[0].from).toEqual({ x: -10, y: -10 })
  expect(traceUnrelated.edges[0].to).toEqual({ x: -8, y: -10 })
  expect(traceUnrelated.junctions).toEqual([{ x: -8, y: -10 }])
})
