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

test("does not share cached results across suppliers with the same part number", async () => {
  const original = circuit()
  const source = original.find(
    (element) => element.type === "source_component",
  )!
  if (source.type !== "source_component") throw new Error("missing source")
  source.supplier_part_numbers = {
    pcbway: ["SHARED-ID"],
    jlcpcb: ["SHARED-ID"],
  }
  const fetchPartCircuitJson = mock(async () => supplierPads)
  await populatePartOrientationMetadata(
    original,
    withSupplier(fetchPartCircuitJson),
  )
  expect(fetchPartCircuitJson).toHaveBeenCalledTimes(2)
})
