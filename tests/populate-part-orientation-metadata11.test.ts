import { expect, mock, test } from "bun:test"
import type { AnyCircuitElement, PcbComponent } from "circuit-json"
import {
  convertCircuitJsonToPickAndPlaceRows,
  populatePartOrientationMetadata,
} from "../index"
import {
  circuit,
  pcb,
  supplierPads,
  withSupplier,
  stripMetadata,
} from "./fixtures/part-orientation-metadata"

for (const shape of ["polygon", "plated-hole"] as const) {
  test(`recovers orientation from ${shape} pads without changing them`, async () => {
    const original = circuit().map((element): AnyCircuitElement => {
      if (element.type !== "pcb_smtpad" || element.shape !== "rect")
        return element
      const { x, y, port_hints, pcb_component_id } = element
      if (shape === "polygon")
        return {
          type: "pcb_smtpad",
          pcb_smtpad_id: element.pcb_smtpad_id,
          pcb_component_id,
          port_hints,
          shape: "polygon",
          layer: "top",
          points: [
            { x: x - 0.5, y: y - 0.5 },
            { x: x + 0.5, y: y - 0.5 },
            { x: x + 0.5, y: y + 0.5 },
            { x: x - 0.5, y: y + 0.5 },
          ],
        }
      return {
        type: "pcb_plated_hole",
        pcb_plated_hole_id: element.pcb_smtpad_id,
        pcb_component_id,
        port_hints,
        shape: "circle",
        layers: ["top", "bottom"],
        x,
        y,
        hole_diameter: 0.5,
        outer_diameter: 1,
      }
    })
    const prepared = await populatePartOrientationMetadata(
      original,
      withSupplier(),
    )
    expect(pcb(prepared).pin1_location).toBe("leftside_top")
    expect(stripMetadata(prepared)).toEqual(original)
  })
}
