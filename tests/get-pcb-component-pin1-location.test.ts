import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { getPcbComponentPin1Location } from "../index"
import generatedCircuit from "./assets/real-supplier/generated-selected-parts.circuit.json"

test("recovers authored frames from real placed pads on both layers without changing geometry", () => {
  const circuit = structuredClone(generatedCircuit) as AnyCircuitElement[]
  const original = structuredClone(circuit)
  const sources = new Map(
    circuit.flatMap((element) =>
      element.type === "source_component"
        ? [[element.source_component_id, element] as const]
        : [],
    ),
  )
  const frames = circuit.flatMap((element) => {
    if (element.type !== "pcb_component") return []
    return [
      [
        sources.get(element.source_component_id)?.name,
        element.layer,
        element.rotation,
        getPcbComponentPin1Location(circuit, element),
      ],
    ]
  })
  expect(frames).toEqual([
    ["D1", "top", 0, "topside_left"],
    ["D2", "top", 90, "topside_left"],
    ["D3", "bottom", 0, "topside_left"],
    ["D4", "bottom", 90, "topside_left"],
    ["U1", "top", 0, "leftside_top"],
    ["U2", "top", 90, "leftside_top"],
    ["U3", "bottom", 0, "leftside_top"],
    ["U4", "bottom", 90, "leftside_top"],
  ])
  expect(circuit).toEqual(original)
})
