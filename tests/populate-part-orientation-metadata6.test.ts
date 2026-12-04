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

test("reports failed supplier lookups with component identity", async () => {
  await expect(
    populatePartOrientationMetadata(
      circuit(),
      withSupplier(
        mock(async () => {
          throw new Error("supplier offline")
        }),
      ),
    ),
  ).rejects.toThrow(
    "D_RGB (jlcpcb:C5378730): supplier orientation lookup failed: supplier offline",
  )
})
