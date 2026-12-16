import { expect, test } from "bun:test"
import { categorizeErrorOrWarning } from "../lib/categorize-error-or-warning"

const routingTypes = [
  "pcb_pad_trace_clearance_error",
  "pcb_via_trace_clearance_error",
  "pcb_trace_too_long_error",
  "pcb_trace_warning",
  "pcb_trace_style_warning",
  "pcb_bus_length_skew_error",
  "pcb_bus_routing_constraint_error",
  "pcb_bus_routing_constraint_warning",
  "pcb_copper_pour_isolated_warning",
]

test("every routing check diagnostic is categorized as routing", () => {
  for (const type of routingTypes) {
    expect({ type, category: categorizeErrorOrWarning(type) }).toEqual({
      type,
      category: "routing",
    })
  }
})
