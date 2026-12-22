import { expect, test } from "bun:test"
import { categorizeErrorOrWarning } from "../lib/categorize-error-or-warning"

test("classify net charging diagnostics with and without declared limits", () => {
  const path = { capacitor_source_component_ids: ["c1"], capacitance: 613.1e-6 }
  const hint = { type: "source_power_inrush_hint", paths: [path] }
  const warning = {
    type: "source_power_inrush_warning",
    warning_type: "source_power_inrush_warning",
    paths: [{ ...path, nominal_voltage: 9, max_charging_current: 3 }],
  }
  expect(categorizeErrorOrWarning(hint)).toBe("netlist")
  expect(categorizeErrorOrWarning(warning)).toBe("netlist")
  expect(categorizeErrorOrWarning({ warning_type: warning.warning_type })).toBe(
    "netlist",
  )
})

test("categorizeErrorOrWarning categorizes known DRC error/warning types", () => {
  expect(categorizeErrorOrWarning("source_trace_not_connected_error")).toBe(
    "netlist",
  )
  expect(categorizeErrorOrWarning("source_pin_must_be_connected_error")).toBe(
    "netlist",
  )
  expect(categorizeErrorOrWarning("source_property_ignored_warning")).toBe(
    "source",
  )
  expect(categorizeErrorOrWarning("source_property_ignored_warning")).not.toBe(
    "netlist",
  )
  expect(
    categorizeErrorOrWarning("source_component_pins_underspecified_warning"),
  ).toBe("pin_specification")
  expect(categorizeErrorOrWarning("source_no_power_pin_defined_warning")).toBe(
    "pin_specification",
  )
  expect(categorizeErrorOrWarning("source_no_ground_pin_defined_warning")).toBe(
    "pin_specification",
  )

  expect(categorizeErrorOrWarning("pcb_placement_error")).toBe("placement")
  expect(categorizeErrorOrWarning("pcb_component_outside_board_error")).toBe(
    "placement",
  )
  expect(categorizeErrorOrWarning("pcb_courtyard_overlap_error")).toBe(
    "placement",
  )
  expect(categorizeErrorOrWarning("pcb_footprint_overlap_error")).toBe(
    "placement",
  )
  expect(
    categorizeErrorOrWarning(
      "pcb_connector_not_in_accessible_orientation_warning",
    ),
  ).toBe("placement")

  expect(categorizeErrorOrWarning("pcb_port_not_connected_error")).toBe(
    "routing",
  )
  expect(categorizeErrorOrWarning("pcb_trace_missing_error")).toBe("routing")
  expect(categorizeErrorOrWarning("pcb_via_clearance_error")).toBe("routing")
})

test("categorizeErrorOrWarning reads error_type/warning_type/type from objects", () => {
  expect(
    categorizeErrorOrWarning({
      error_type: "source_pin_must_be_connected_error",
    }),
  ).toBe("netlist")
  expect(
    categorizeErrorOrWarning({
      type: "source_property_ignored_warning",
      error_type: "source_property_ignored_warning",
    }),
  ).toBe("source")
  expect(
    categorizeErrorOrWarning({
      warning_type: "source_no_power_pin_defined_warning",
    }),
  ).toBe("pin_specification")

  expect(
    categorizeErrorOrWarning({
      warning_type: "pcb_connector_not_in_accessible_orientation_warning",
    }),
  ).toBe("placement")

  expect(categorizeErrorOrWarning({ type: "pcb_trace_error" })).toBe("routing")
})

test("categorizeErrorOrWarning returns unknown when no mapping exists", () => {
  expect(categorizeErrorOrWarning("totally_unknown_error")).toBe("unknown")
  expect(categorizeErrorOrWarning({})).toBe("unknown")
})
