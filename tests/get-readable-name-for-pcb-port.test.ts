import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { getReadableNameForPcbPort } from "../lib/readable-name-functions/get-readable-name-for-pcb-port"

test("falls back to pin_number and source_port.name when port_hints are absent or empty", () => {
  const baseElements: AnyCircuitElement[] = [
    {
      type: "source_component",
      source_component_id: "sc1",
      name: "U1",
      ftype: "simple_chip",
    },
    {
      type: "pcb_component",
      pcb_component_id: "pc1",
      source_component_id: "sc1",
      width: 4,
      height: 4,
      rotation: 0,
      center: { x: 0, y: 0 },
      layer: "top",
      obstructs_within_bounds: false,
    },
    {
      type: "pcb_port",
      pcb_port_id: "pcb_port_0",
      pcb_component_id: "pc1",
      source_port_id: "sp1",
      x: 0,
      y: 0,
      layers: ["top"],
    },
  ]
  const basePort = {
    type: "source_port" as const,
    source_port_id: "sp1",
    source_component_id: "sc1",
    name: "VCC",
  }

  expect(
    getReadableNameForPcbPort(
      [
        ...baseElements,
        { ...basePort, port_hints: ["1", "VCC"], pin_number: 3 },
      ],
      "pcb_port_0",
    ),
  ).toBe("pcb_port[.U1 > .1]")

  expect(
    getReadableNameForPcbPort(
      [...baseElements, { ...basePort, pin_number: 3 }],
      "pcb_port_0",
    ),
  ).toBe("pcb_port[.U1 > .3]")

  expect(
    getReadableNameForPcbPort([...baseElements, basePort], "pcb_port_0"),
  ).toBe("pcb_port[.U1 > .VCC]")

  expect(
    getReadableNameForPcbPort(
      [...baseElements, { ...basePort, port_hints: [] }],
      "pcb_port_0",
    ),
  ).toBe("pcb_port[.U1 > .VCC]")
})
