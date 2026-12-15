import type { AnyCircuitElement, SourceComponentBase } from "circuit-json"

export type SourceComponentId = SourceComponentBase["source_component_id"]

/** Source-only circuits and older PCB-only population flags describe the same assembly decision. */
export function getUnpopulatedSourceComponentIds(
  circuitJson: AnyCircuitElement[],
): Set<SourceComponentId> {
  const unpopulatedSourceComponentIds = new Set<SourceComponentId>()
  for (const element of circuitJson) {
    if (
      (element.type === "source_component" ||
        element.type === "pcb_component") &&
      element.do_not_place
    )
      unpopulatedSourceComponentIds.add(element.source_component_id)
  }
  return unpopulatedSourceComponentIds
}
