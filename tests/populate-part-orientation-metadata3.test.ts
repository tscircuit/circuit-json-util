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

test("preserves explicit frames without numbered pads or supplier lookup", async () => {
  const original = circuit().filter((e) => e.type !== "pcb_smtpad")
  Object.assign(pcb(original), {
    layer: "bottom",
    pin1_location: "leftside_top",
    supplier_pin1_location_map: {
      jlcpcb: "bottomside_left",
      pcbway: "leftside_top",
    },
  })
  expect(
    await populatePartOrientationMetadata(original, {
      partsEngineDisabled: true,
    }),
  ).toEqual(original)
})
