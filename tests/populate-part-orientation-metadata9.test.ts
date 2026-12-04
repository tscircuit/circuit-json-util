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

test("fetches repeated supplier part numbers only once", async () => {
  const original = circuit()
  original.push({
    ...pcb(original),
    pcb_component_id: "second",
    pin1_location: "leftside_top",
  })
  const fetchPartCircuitJson = mock(async () => supplierPads)
  await populatePartOrientationMetadata(
    original,
    withSupplier(fetchPartCircuitJson),
  )
  expect(fetchPartCircuitJson).toHaveBeenCalledTimes(1)
})
