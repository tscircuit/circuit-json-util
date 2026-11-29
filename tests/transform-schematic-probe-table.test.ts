import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { compose, rotateDEG, translate } from "transformation-matrix"
import {
  transformSchematicElement,
  transformSchematicElements,
} from "../lib/transform-soup-elements"

describe("transformSchematicElement for voltage probes and tables", () => {
  test("translates schematic_voltage_probe, schematic_table, and schematic_table_cell", () => {
    const elements: AnyCircuitElement[] = [
      {
        type: "schematic_voltage_probe",
        schematic_voltage_probe_id: "probe_1",
        schematic_trace_id: "trace_1",
        position: { x: 1, y: 2 },
      },
      {
        type: "schematic_table",
        schematic_table_id: "table_1",
        anchor_position: { x: 3, y: 4 },
        column_widths: [2, 2],
        row_heights: [1, 1],
      },
      {
        type: "schematic_table_cell",
        schematic_table_cell_id: "cell_1",
        schematic_table_id: "table_1",
        start_row_index: 0,
        end_row_index: 0,
        start_column_index: 0,
        end_column_index: 0,
        center: { x: 4, y: 4.5 },
        width: 2,
        height: 1,
      },
    ]

    const transformed = transformSchematicElements(elements, translate(5, -3))

    const probe = transformed[0] as Extract<
      AnyCircuitElement,
      { type: "schematic_voltage_probe" }
    >
    expect(probe.position.x).toBeCloseTo(6)
    expect(probe.position.y).toBeCloseTo(-1)

    const table = transformed[1] as Extract<
      AnyCircuitElement,
      { type: "schematic_table" }
    >
    expect(table.anchor_position.x).toBeCloseTo(8)
    expect(table.anchor_position.y).toBeCloseTo(1)

    const cell = transformed[2] as Extract<
      AnyCircuitElement,
      { type: "schematic_table_cell" }
    >
    expect(cell.center.x).toBeCloseTo(9)
    expect(cell.center.y).toBeCloseTo(1.5)
  })

  test("applies composed rotation and translation to voltage probe, table, and table cell", () => {
    const matrix = compose(translate(10, 20), rotateDEG(90))

    const probe = transformSchematicElement(
      {
        type: "schematic_voltage_probe",
        schematic_voltage_probe_id: "probe_2",
        schematic_trace_id: "trace_2",
        position: { x: 2, y: 1 },
      },
      matrix,
    ) as Extract<AnyCircuitElement, { type: "schematic_voltage_probe" }>
    expect(probe.position.x).toBeCloseTo(9)
    expect(probe.position.y).toBeCloseTo(22)

    const table = transformSchematicElement(
      {
        type: "schematic_table",
        schematic_table_id: "table_2",
        anchor_position: { x: 1, y: 0 },
        column_widths: [2],
        row_heights: [1],
      },
      matrix,
    ) as Extract<AnyCircuitElement, { type: "schematic_table" }>
    expect(table.anchor_position.x).toBeCloseTo(10)
    expect(table.anchor_position.y).toBeCloseTo(21)

    const cell = transformSchematicElement(
      {
        type: "schematic_table_cell",
        schematic_table_cell_id: "cell_2",
        schematic_table_id: "table_2",
        start_row_index: 0,
        end_row_index: 0,
        start_column_index: 0,
        end_column_index: 0,
        center: { x: 0, y: 3 },
        width: 2,
        height: 1,
      },
      matrix,
    ) as Extract<AnyCircuitElement, { type: "schematic_table_cell" }>
    expect(cell.center.x).toBeCloseTo(7)
    expect(cell.center.y).toBeCloseTo(20)
  })
})
