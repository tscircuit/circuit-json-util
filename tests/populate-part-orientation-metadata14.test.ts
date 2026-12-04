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

test("a supplier filter skips other suppliers' lookups and validation", async () => {
  const original = circuit()
  const source = original.find(
    (element) => element.type === "source_component",
  )!
  if (source.type !== "source_component") throw new Error("missing source")
  source.supplier_part_numbers = {
    jlcpcb: ["C5378730"],
    pcbway: ["PCBWAY-LED"],
  }
  pcb(original).supplier_pin1_location_map = { jlcpcb: "leftside_bottom" }
  const fetched: string[] = []
  const prepared = await populatePartOrientationMetadata(original, {
    supplier: "pcbway",
    partsEngine: {
      fetchPartCircuitJson: ({ supplierPartNumber }) => {
        fetched.push(supplierPartNumber!)
        return supplierPads
      },
    },
  })
  expect(fetched).toEqual(["PCBWAY-LED"])
  expect(pcb(prepared).supplier_pin1_location_map).toEqual({
    pcbway: "bottomside_left",
    jlcpcb: "leftside_bottom",
  })
})
