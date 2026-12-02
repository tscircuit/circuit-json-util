import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { repositionPcbGroupTo } from "../lib/reposition-pcb-group"

test("repositionPcbGroupTo moves pad-linked and plated-hole through_pad trace segments", () => {
  const circuitJson: AnyCircuitElement[] = [
    {
      type: "source_group",
      source_group_id: "g1",
    },
    {
      type: "source_component",
      source_component_id: "sc1",
      source_group_id: "g1",
      name: "U1",
      ftype: "simple_chip",
    },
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
      type: "pcb_port",
      pcb_port_id: "pp2",
      pcb_component_id: "pc1",
      source_port_id: "sp2",
      x: 0.5,
      y: 0,
      layers: ["top", "bottom"],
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
      type: "pcb_plated_hole",
      pcb_plated_hole_id: "hole1",
      pcb_port_id: "pp2",
      x: 0.5,
      y: 0,
      outer_diameter: 1,
      hole_diameter: 0.5,
      layers: ["top", "bottom"],
      shape: "circle",
      port_hints: ["2"],
    },
    {
      type: "pcb_trace",
      pcb_trace_id: "trace_pad",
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
    {
      type: "pcb_trace",
      pcb_trace_id: "trace_hole",
      route: [
        {
          route_type: "through_pad",
          pcb_plated_hole_id: "hole1",
          start: { x: 0.25, y: 0 },
          end: { x: 0.75, y: 0 },
          width: 0.2,
          start_layer: "top",
          end_layer: "bottom",
        },
      ],
    },
    {
      type: "pcb_trace",
      pcb_trace_id: "trace_other",
      route: [
        {
          route_type: "through_pad",
          pcb_smtpad_id: "other_pad",
          start: { x: 20, y: 20 },
          end: { x: 21, y: 20 },
          width: 0.2,
          start_layer: "top",
          end_layer: "top",
        },
      ],
    },
  ]

  repositionPcbGroupTo(circuitJson, "g1", { x: 10, y: 5 })

  const tracePad = circuitJson.find(
    (e) => e.type === "pcb_trace" && e.pcb_trace_id === "trace_pad",
  )
  if (!tracePad || tracePad.type !== "pcb_trace") {
    throw new Error("Expected trace_pad")
  }
  const padSeg = tracePad.route[0]
  if (!padSeg || padSeg.route_type !== "through_pad") {
    throw new Error("Expected through_pad segment on trace_pad")
  }
  expect(padSeg.start).toEqual({ x: 9, y: 5 })
  expect(padSeg.end).toEqual({ x: 10, y: 5 })

  const traceHole = circuitJson.find(
    (e) => e.type === "pcb_trace" && e.pcb_trace_id === "trace_hole",
  )
  if (!traceHole || traceHole.type !== "pcb_trace") {
    throw new Error("Expected trace_hole")
  }
  const holeSeg = traceHole.route[0]
  if (!holeSeg || holeSeg.route_type !== "through_pad") {
    throw new Error("Expected through_pad segment on trace_hole")
  }
  expect(holeSeg.start).toEqual({ x: 10.25, y: 5 })
  expect(holeSeg.end).toEqual({ x: 10.75, y: 5 })

  const traceOther = circuitJson.find(
    (e) => e.type === "pcb_trace" && e.pcb_trace_id === "trace_other",
  )
  if (!traceOther || traceOther.type !== "pcb_trace") {
    throw new Error("Expected trace_other")
  }
  const otherSeg = traceOther.route[0]
  if (!otherSeg || otherSeg.route_type !== "through_pad") {
    throw new Error("Expected through_pad segment on trace_other")
  }
  expect(otherSeg.start).toEqual({ x: 20, y: 20 })
  expect(otherSeg.end).toEqual({ x: 21, y: 20 })
})
