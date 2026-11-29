import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { repositionPcbComponentTo } from "../lib/reposition-pcb-component"

test("repositionPcbComponentTo moves pad-linked solder paste and through_pad trace segments", () => {
  const circuitJson: AnyCircuitElement[] = [
    {
      type: "pcb_component",
      pcb_component_id: "pc1",
      source_component_id: "sc1",
      center: { x: 0, y: 0 },
      layer: "top",
      rotation: 0,
      width: 2,
      height: 2,
      obstructs_within_bounds: true,
    },
    {
      type: "pcb_port",
      pcb_port_id: "pp1",
      pcb_component_id: "pc1",
      source_port_id: "sp1",
      x: -0.5,
      y: 0,
      layers: ["top"],
    },
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "pad1",
      pcb_port_id: "pp1",
      x: -0.5,
      y: 0,
      width: 1,
      height: 1,
      layer: "top",
      shape: "rect",
    },
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "paste1",
      pcb_smtpad_id: "pad1",
      x: -0.5,
      y: 0,
      width: 0.7,
      height: 0.7,
      layer: "top",
      shape: "rect",
    },
    {
      type: "pcb_trace",
      pcb_trace_id: "trace1",
      route: [
        {
          route_type: "through_pad",
          pcb_smtpad_id: "pad1",
          start: { x: -1, y: 0 },
          end: { x: 0, y: 0 },
          width: 0.2,
          start_layer: "top",
          end_layer: "top",
        },
      ],
    },
  ]

  repositionPcbComponentTo(circuitJson, "pc1", { x: 10, y: 5 })

  const paste = circuitJson[3]
  if (!paste || paste.type !== "pcb_solder_paste" || paste.shape !== "rect") {
    throw new Error("Expected rectangular pcb_solder_paste")
  }
  expect({ x: paste.x, y: paste.y }).toEqual({ x: 9.5, y: 5 })

  const trace = circuitJson[4]
  if (
    !trace ||
    trace.type !== "pcb_trace" ||
    trace.route[0]?.route_type !== "through_pad"
  ) {
    throw new Error("Expected through_pad trace")
  }
  expect(trace.route[0].start).toEqual({ x: 9, y: 5 })
  expect(trace.route[0].end).toEqual({ x: 10, y: 5 })
})
