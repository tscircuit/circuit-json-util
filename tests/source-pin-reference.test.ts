import { expect, test } from "bun:test"
import type { SourcePort } from "circuit-json"
import { findSourcePortByPinReference } from "../index"

test("physical references stay unique when a component has repeated ground labels", () => {
  const sourcePorts: SourcePort[] = [
    {
      type: "source_port",
      source_port_id: "power_ground",
      name: "GND",
      pin_number: 3,
      port_hints: ["PGND"],
    },
    {
      type: "source_port",
      source_port_id: "control_ground",
      name: "GND",
      pin_number: 9,
    },
  ]
  expect(findSourcePortByPinReference(sourcePorts, "pin3")).toBe(sourcePorts[0])
  expect(findSourcePortByPinReference(sourcePorts, "9")).toBe(sourcePorts[1])
  expect(findSourcePortByPinReference(sourcePorts, "PGND")).toBe(sourcePorts[0])
  expect(findSourcePortByPinReference(sourcePorts, "GND")).toBeUndefined()
  expect(
    findSourcePortByPinReference(sourcePorts, "power_ground"),
  ).toBeUndefined()
})
