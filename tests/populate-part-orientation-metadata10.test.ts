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

test("excludes DNP parts, test points, and components without supplier part numbers", async () => {
  for (const kind of ["dnp", "testpoint", "no-supplier"]) {
    const original = circuit()
    const source = original.find(
      (element) => element.type === "source_component",
    )!
    if (kind === "dnp") pcb(original).do_not_place = true
    if (source.type === "source_component") {
      if (kind === "testpoint")
        Object.assign(source, { ftype: "simple_test_point" })
      if (kind === "no-supplier") delete source.supplier_part_numbers
    }
    expect(await populatePartOrientationMetadata(original, {})).toEqual(
      original,
    )
  }
})
