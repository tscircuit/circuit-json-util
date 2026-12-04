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

test("rejects absent supplier geometry and incompatible frames", async () => {
  await expect(
    populatePartOrientationMetadata(
      circuit(),
      withSupplier(mock(async () => [])),
    ),
  ).rejects.toThrow("cannot determine supplier pin-1 orientation")
  const original = circuit()
  pcb(original).supplier_pin1_location_map = { jlcpcb: "leftside_bottom" }
  await expect(populatePartOrientationMetadata(original, {})).rejects.toThrow(
    "cannot be matched by rotation",
  )
})
