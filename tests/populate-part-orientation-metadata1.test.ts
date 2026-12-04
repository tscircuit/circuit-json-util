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

test("recovers SK9822 authored frame from routed pads without moving any geometry", async () => {
  const original = circuit()
  const before = structuredClone(original)
  const fetchPartCircuitJson = mock(async () => supplierPads)
  const platformFetch = fetch
  const prepared = await populatePartOrientationMetadata(original, {
    ...withSupplier(fetchPartCircuitJson),
    platformFetch,
  })
  expect(original).toEqual(before)
  expect(stripMetadata(prepared)).toEqual(before)
  expect(pcb(prepared).pin1_location).toBe("leftside_top")
  expect(pcb(prepared).supplier_pin1_location_map?.jlcpcb).toBe(
    "bottomside_left",
  )

  expect(fetchPartCircuitJson).toHaveBeenCalledWith({
    supplierPartNumber: "C5378730",
    platformFetch,
  })
  expect(
    convertCircuitJsonToPickAndPlaceRows(prepared, { supplier: "jlcpcb" })[0]!
      .rotation,
  ).toBe(90)
})
