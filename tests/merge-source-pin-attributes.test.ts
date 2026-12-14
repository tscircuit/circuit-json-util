import { expect, test } from "bun:test"
import { mergeSourcePinAttributes } from "../index"
import type { SourcePinAttributes } from "circuit-json"

test("project selections preserve inherited hardware bounds and controlled supplies without mutating a reusable part", () => {
  const inherited: SourcePinAttributes = {
    requires_decoupling_capacitor: true,
    min_decoupling_capacitance: 1e-6,
    max_decoupling_capacitance: 10e-6,
    controlled_power_pins: ["VOUT"],
  }
  const original = structuredClone(inherited)
  const merged = mergeSourcePinAttributes({
    inherited,
    declared: {
      requires_decoupling_capacitor: false,
      min_decoupling_capacitance: 1e-9,
      max_decoupling_capacitance: 2e-6,
      controlled_power_pins: ["VOUT2"],
      firmware_control_mode: "firmware_shutdown",
    },
  })
  expect(merged).toMatchObject({
    requires_decoupling_capacitor: true,
    min_decoupling_capacitance: 1e-6,
    max_decoupling_capacitance: 2e-6,
    controlled_power_pins: ["VOUT", "VOUT2"],
    firmware_control_mode: "firmware_shutdown",
  })
  expect(inherited).toEqual(original)
})
