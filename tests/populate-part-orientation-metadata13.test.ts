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

test("processes the first candidate for each supplier by default, matching core", async () => {
  const original = circuit()
  const source = original.find(
    (element) => element.type === "source_component",
  )!
  if (source.type !== "source_component") throw new Error("missing source")
  source.supplier_part_numbers = {
    pcbway: ["PCBWAY-LED", "OTHER-LED"],
    jlcpcb: ["C5378730"],
  }
  const fetched: string[] = []
  const prepared = await populatePartOrientationMetadata(original, {
    partsEngine: {
      fetchPartCircuitJson: ({ supplierPartNumber }) => {
        fetched.push(supplierPartNumber!)
        return supplierPads
      },
    },
  })
  expect(fetched).toEqual(["PCBWAY-LED", "C5378730"])
  expect(pcb(prepared).supplier_pin1_location_map).toEqual({
    pcbway: "bottomside_left",
    jlcpcb: "bottomside_left",
  })
})
