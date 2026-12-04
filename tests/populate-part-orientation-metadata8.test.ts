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

test("rejects missing numbered pads rather than fabricating local orientation metadata", async () => {
  const original = circuit().filter((element) => element.type !== "pcb_smtpad")
  await expect(
    populatePartOrientationMetadata(original, withSupplier()),
  ).rejects.toThrow("cannot determine authored pin-1 orientation")
})
