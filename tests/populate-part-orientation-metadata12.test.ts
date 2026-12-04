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

test("populates a non-JLCPCB supplier through the injected parts engine", async () => {
  const original = circuit()
  const source = original.find(
    (element) => element.type === "source_component",
  )!
  if (source.type !== "source_component") throw new Error("missing source")
  source.supplier_part_numbers = { pcbway: ["PCBWAY-LED", "UNSELECTED"] }
  const fetchPartCircuitJson = mock(async () => supplierPads)
  const prepared = await populatePartOrientationMetadata(
    original,
    withSupplier(fetchPartCircuitJson),
  )
  expect(fetchPartCircuitJson).toHaveBeenCalledWith({
    supplierPartNumber: "PCBWAY-LED",
    platformFetch: undefined,
  })
  expect(fetchPartCircuitJson).toHaveBeenCalledTimes(1)
  expect(pcb(prepared).supplier_pin1_location_map).toEqual({
    pcbway: "bottomside_left",
  })
  expect(
    convertCircuitJsonToPickAndPlaceRows(prepared, {
      supplier: "pcbway",
      requireSupplierRotation: true,
    })[0]!.rotation,
  ).toBe(90)
  expect(stripMetadata(prepared)).toEqual(original)
})
