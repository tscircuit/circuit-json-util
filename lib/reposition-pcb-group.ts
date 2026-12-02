import type { AnyCircuitElement } from "circuit-json"
import { buildSubtree } from "./subtree"
import { findBoundsAndCenter } from "./find-bounds-and-center"
import { transformPCBElements } from "./transform-soup-elements"
import { translate } from "transformation-matrix"

const findAllDescendantGroupIds = (
  circuitJson: AnyCircuitElement[],
  parentGroupId: string,
): string[] => {
  const childGroupIds: string[] = []
  const directChildren = circuitJson
    .filter(
      (elm) =>
        elm.type === "source_group" &&
        (elm as any).parent_source_group_id === parentGroupId,
    )
    .map((elm) => (elm as any).source_group_id)

  childGroupIds.push(...directChildren)

  // Recursively find descendants of child groups
  for (const childId of directChildren) {
    childGroupIds.push(...findAllDescendantGroupIds(circuitJson, childId))
  }

  return childGroupIds
}

export const repositionPcbGroupTo = (
  circuitJson: AnyCircuitElement[],
  source_group_id: string,
  newCenter: { x: number; y: number },
) => {
  // Find all descendant group IDs
  const allGroupIds = [
    source_group_id,
    ...findAllDescendantGroupIds(circuitJson, source_group_id),
  ]

  // Get all elements for each group (including the main group and its descendants)
  const allGroupElements = new Set<AnyCircuitElement>()

  for (const groupId of allGroupIds) {
    const groupElements = buildSubtree(circuitJson, {
      source_group_id: groupId,
    })
    groupElements.forEach((elm) => allGroupElements.add(elm))
  }

  // Get all port, pad, and plated-hole IDs from elements in the group
  const portIds = new Set<string>()
  const smtpadIds = new Set<string>()
  const platedHoleIds = new Set<string>()

  for (const elm of allGroupElements) {
    if (elm.type === "pcb_port") {
      portIds.add(elm.pcb_port_id)
    } else if (elm.type === "pcb_smtpad") {
      smtpadIds.add(elm.pcb_smtpad_id)
    } else if (elm.type === "pcb_plated_hole") {
      platedHoleIds.add(elm.pcb_plated_hole_id)
    }
  }

  // Find additional traces that connect to these ports or pads
  const additionalTraces = circuitJson.filter((elm) => {
    if (elm.type !== "pcb_trace") return false
    if (allGroupElements.has(elm)) return false // already included

    const anyElm: any = elm

    // Check direct port connections
    if (anyElm.start_pcb_port_id && portIds.has(anyElm.start_pcb_port_id))
      return true
    if (anyElm.end_pcb_port_id && portIds.has(anyElm.end_pcb_port_id))
      return true

    // Check route point and through_pad connections
    if (
      Array.isArray(anyElm.route) &&
      anyElm.route.some(
        (pt: any) =>
          (pt.start_pcb_port_id && portIds.has(pt.start_pcb_port_id)) ||
          (pt.end_pcb_port_id && portIds.has(pt.end_pcb_port_id)) ||
          (pt.pcb_smtpad_id && smtpadIds.has(pt.pcb_smtpad_id)) ||
          (pt.pcb_plated_hole_id && platedHoleIds.has(pt.pcb_plated_hole_id)),
      )
    )
      return true

    return false
  })

  // Add additional traces to the elements to move
  additionalTraces.forEach((trace) => allGroupElements.add(trace))

  // Filter to only PCB elements that can be repositioned
  const pcbElements = Array.from(allGroupElements).filter((elm) =>
    elm.type.startsWith("pcb_"),
  )

  if (pcbElements.length === 0) return

  // Calculate current bounds and center of the group
  const { center: currentCenter } = findBoundsAndCenter(pcbElements)

  // Calculate translation needed
  const dx = newCenter.x - currentCenter.x
  const dy = newCenter.y - currentCenter.y

  // Create translation matrix
  const matrix = translate(dx, dy)

  // Apply transformation to all PCB elements in the group
  transformPCBElements(pcbElements, matrix)
}
