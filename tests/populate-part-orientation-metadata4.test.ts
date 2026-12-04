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

test("rejects bottom-side frames without numbered pads", async () => {
  const original = circuit().filter((e) => e.type !== "pcb_smtpad")
  pcb(original).layer = "bottom"
  await expect(
    populatePartOrientationMetadata(original, withSupplier()),
  ).rejects.toThrow(
    "cannot determine authored pin-1 orientation from numbered pads",
  )
})
