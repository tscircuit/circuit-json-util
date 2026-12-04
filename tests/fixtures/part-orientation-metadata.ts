import { mock } from "bun:test"
import type { AnyCircuitElement, PcbComponent } from "circuit-json"
import type { PartOrientationOptions } from "../../index"
import fixture from "../assets/sk9822-routed-without-orientation.circuit.json"

const circuit = () => structuredClone(fixture) as AnyCircuitElement[]
const pcb = (elements: AnyCircuitElement[]) =>
  elements.find(
    (element): element is PcbComponent => element.type === "pcb_component",
  )!
// Controlled supplier frame: pin 1 bottom-left, pin 2 bottom-right.
// This fixture tests conversion, not JLCPCB's physical SK9822 reel orientation.
const supplierPads: AnyCircuitElement[] = [
  [1, -1, -2],
  [2, 1, -2],
  [3, 1, 2],
  [4, -1, 2],
].map(([pin, x, y]) => ({
  type: "pcb_smtpad",
  pcb_smtpad_id: `pad${pin}`,
  pcb_component_id: "supplier",
  shape: "rect",
  layer: "top",
  x: x!,
  y: y!,
  width: 1,
  height: 1,
  port_hints: [`pin${pin}`],
}))
const withSupplier = (
  fetchPartCircuitJson = mock(async () => supplierPads),
): PartOrientationOptions => ({
  partsEngine: { fetchPartCircuitJson },
})
const stripMetadata = (elements: AnyCircuitElement[]) =>
  elements.map((element) => {
    if (element.type !== "pcb_component") return element
    const { pin1_location, supplier_pin1_location_map, ...rest } = element
    return rest
  })
export { circuit, pcb, supplierPads, withSupplier, stripMetadata }
