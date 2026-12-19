import { expect, test } from "bun:test"
import { schematic_port } from "circuit-json"
import { rotateDEG, translate } from "transformation-matrix"
import {
  transformSchematicElement,
  transformSchematicElements,
} from "../lib/transform-soup-elements"

const groupPort = () =>
  schematic_port.parse({
    type: "schematic_port",
    schematic_port_id: "port1",
    source_port_id: "source1",
    schematic_group_id: "group1",
    center: { x: 3, y: 1 },
    boundary_position: { x: 2, y: 1 },
    facing_direction: "right",
  })

test("translation moves both ends of a group port stem", () => {
  const port = groupPort()
  transformSchematicElement(port, translate(10, 4))

  expect(port.center).toEqual({ x: 13, y: 5 })
  expect(port.boundary_position).toEqual({ x: 12, y: 5 })
  expect(port.schematic_group_id).toBe("group1")
  expect(port.facing_direction).toBe("right")
})

test("a quarter turn rotates the stem along with the terminal", () => {
  const port = groupPort()
  transformSchematicElements([port], rotateDEG(90))

  expect(port.center.x).toBeCloseTo(-1)
  expect(port.center.y).toBeCloseTo(3)
  expect(port.boundary_position?.x).toBeCloseTo(-1)
  expect(port.boundary_position?.y).toBeCloseTo(2)
  expect(port.facing_direction).toBe("up")
})

test("ports without a boundary position keep it absent", () => {
  const port = schematic_port.parse({
    type: "schematic_port",
    schematic_port_id: "port2",
    source_port_id: "source2",
    schematic_component_id: "component1",
    center: { x: 0, y: 0 },
  })
  transformSchematicElement(port, translate(-2, 3))

  expect(port.center).toEqual({ x: -2, y: 3 })
  expect("boundary_position" in port).toBe(false)
})
