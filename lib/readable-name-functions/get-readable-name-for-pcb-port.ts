import type { AnyCircuitElement } from "circuit-json"
import { cju } from "../cju"

export const getReadableNameForPcbPort = (
  soup: AnyCircuitElement[],
  pcb_port_id: string,
): string => {
  const pcbPort = cju(soup).pcb_port.get(pcb_port_id)
  if (!pcbPort) {
    return `pcb_port[#${pcb_port_id}]`
  }

  // Get the component information
  const pcbComponent = pcbPort.pcb_component_id
    ? cju(soup).pcb_component.get(pcbPort.pcb_component_id)
    : undefined

  if (!pcbComponent) {
    return `pcb_port[#${pcb_port_id}]`
  }

  // Get the source component information
  const sourceComponent = cju(soup).source_component.get(
    pcbComponent.source_component_id,
  )

  if (!sourceComponent) {
    return `pcb_port[#${pcb_port_id}]`
  }

  // Get the source port information
  const sourcePort = cju(soup).source_port.get(pcbPort.source_port_id)

  if (!sourcePort) {
    return `pcb_port[#${pcb_port_id}]`
  }

  // Determine the pad number or hint
  const firstPortHint = sourcePort.port_hints?.[0]
  let padIdentifier: string
  if (firstPortHint) {
    padIdentifier = firstPortHint
  } else if (sourcePort.pin_number !== undefined) {
    padIdentifier = String(sourcePort.pin_number)
  } else if (sourcePort.name) {
    padIdentifier = sourcePort.name
  } else {
    padIdentifier = pcb_port_id
  }

  return `pcb_port[.${sourceComponent.name} > .${padIdentifier}]`
}
