import type { AnyCircuitElement } from "circuit-json"
import { transformPCBElements } from "./transform-soup-elements"
import { translate } from "transformation-matrix"

export const repositionPcbComponentTo = (
  circuitJson: AnyCircuitElement[],
  pcb_component_id: string,
  newCenter: { x: number; y: number },
) => {
  const pcbComponent = circuitJson.find(
    (e) =>
      e.type === "pcb_component" &&
      (e as any).pcb_component_id === pcb_component_id,
  )
  if (!pcbComponent) return

  const currentCenter =
    "center" in pcbComponent
      ? (pcbComponent as any).center
      : { x: (pcbComponent as any).x, y: (pcbComponent as any).y }

  const dx = newCenter.x - currentCenter.x
  const dy = newCenter.y - currentCenter.y

  const portIds = circuitJson
    .filter(
      (e) =>
        e.type === "pcb_port" &&
        (e as any).pcb_component_id === pcb_component_id,
    )
    .map((e) => (e as any).pcb_port_id)

  const smtpadIds = new Set<string>()
  const platedHoleIds = new Set<string>()
  for (const elm of circuitJson) {
    if (
      elm.type === "pcb_smtpad" &&
      (elm.pcb_component_id === pcb_component_id ||
        (elm.pcb_port_id !== undefined && portIds.includes(elm.pcb_port_id)))
    ) {
      smtpadIds.add(elm.pcb_smtpad_id)
    } else if (
      elm.type === "pcb_plated_hole" &&
      (elm.pcb_component_id === pcb_component_id ||
        (elm.pcb_port_id !== undefined && portIds.includes(elm.pcb_port_id)))
    ) {
      platedHoleIds.add(elm.pcb_plated_hole_id)
    }
  }

  const elementsToMove = circuitJson.filter((elm) => {
    if (elm === pcbComponent) return true
    const anyElm: any = elm
    if (anyElm.pcb_component_id === pcb_component_id) return true
    if (
      Array.isArray(anyElm.pcb_component_ids) &&
      anyElm.pcb_component_ids.includes(pcb_component_id)
    )
      return true
    if (anyElm.pcb_port_id && portIds.includes(anyElm.pcb_port_id)) return true
    if (
      Array.isArray(anyElm.pcb_port_ids) &&
      anyElm.pcb_port_ids.some((id: string) => portIds.includes(id))
    )
      return true
    if (anyElm.start_pcb_port_id && portIds.includes(anyElm.start_pcb_port_id))
      return true
    if (anyElm.end_pcb_port_id && portIds.includes(anyElm.end_pcb_port_id))
      return true
    if (
      Array.isArray(anyElm.route) &&
      anyElm.route.some(
        (pt: any) =>
          (pt.start_pcb_port_id && portIds.includes(pt.start_pcb_port_id)) ||
          (pt.end_pcb_port_id && portIds.includes(pt.end_pcb_port_id)) ||
          (pt.pcb_smtpad_id && smtpadIds.has(pt.pcb_smtpad_id)) ||
          (pt.pcb_plated_hole_id && platedHoleIds.has(pt.pcb_plated_hole_id)),
      )
    )
      return true
    if (
      (anyElm.pcb_smtpad_id && smtpadIds.has(anyElm.pcb_smtpad_id)) ||
      (anyElm.pcb_plated_hole_id &&
        platedHoleIds.has(anyElm.pcb_plated_hole_id))
    )
      return true
    return false
  })

  const matrix = translate(dx, dy)
  transformPCBElements(elementsToMove, matrix)
}
