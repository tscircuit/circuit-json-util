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

test("reports disabled lookup instead of exporting an unverified rotation", async () => {
  const fetchPartCircuitJson = mock(async () => supplierPads)
  await expect(
    populatePartOrientationMetadata(circuit(), {
      ...withSupplier(fetchPartCircuitJson),
      partsEngineDisabled: true,
    }),
  ).rejects.toThrow(
    "D_RGB (jlcpcb:C5378730): supplier pin-1 orientation is missing",
  )
  expect(fetchPartCircuitJson).not.toHaveBeenCalled()
})
