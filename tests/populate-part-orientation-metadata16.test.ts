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

test("reports non-JLCPCB lookup failures and deduplicates synchronous failures", async () => {
  const original = circuit()
  const source = original.find(
    (element) => element.type === "source_component",
  )!
  if (source.type !== "source_component") throw new Error("missing source")
  source.supplier_part_numbers = { pcbway: ["PCBWAY-LED"] }
  original.push({
    ...pcb(original),
    pcb_component_id: "second",
    pin1_location: "leftside_top",
  })
  const fetchPartCircuitJson = mock(() => {
    throw new Error("offline")
  })
  const before = structuredClone(original)
  await expect(
    populatePartOrientationMetadata(original, {
      partsEngine: { fetchPartCircuitJson },
    }),
  ).rejects.toThrow(
    "D_RGB (pcbway:PCBWAY-LED): supplier orientation lookup failed: offline",
  )
  expect(fetchPartCircuitJson).toHaveBeenCalledTimes(1)
  expect(original).toEqual(before)
})
