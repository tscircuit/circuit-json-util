import { expect, test } from "bun:test"
import { categorizeErrorOrWarning } from "../lib/categorize-error-or-warning"

test("firmware compatibility errors are netlist diagnostics", () => {
  expect(categorizeErrorOrWarning("source_firmware_compatibility_warning")).toBe(
    "netlist",
  )
})
