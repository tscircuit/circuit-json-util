import type { AnyCircuitElement, PcbRenderLayer } from "circuit-json"

export function getElementRenderLayers(
  element: AnyCircuitElement,
): PcbRenderLayer[] {
  // Copper elements (pads, traces, copper pour, copper text)
  if (element.type === "pcb_smtpad") {
    const layer = element.layer
    return [`${layer}_copper` as PcbRenderLayer]
  }

  if (element.type === "pcb_trace") {
    // Traces can span multiple layers, return all layers from route
    if (!element.route || !Array.isArray(element.route)) return []
    const layers = new Set<PcbRenderLayer>()
    for (const point of element.route) {
      if ("layer" in point && point.layer) {
        layers.add(`${point.layer}_copper` as PcbRenderLayer)
      }
      if ("from_layer" in point && point.from_layer) {
        layers.add(`${point.from_layer}_copper` as PcbRenderLayer)
      }
      if ("to_layer" in point && point.to_layer) {
        layers.add(`${point.to_layer}_copper` as PcbRenderLayer)
      }
      if ("start_layer" in point && point.start_layer) {
        layers.add(`${point.start_layer}_copper` as PcbRenderLayer)
      }
      if ("end_layer" in point && point.end_layer) {
        layers.add(`${point.end_layer}_copper` as PcbRenderLayer)
      }
    }
    return Array.from(layers)
  }

  if (element.type === "pcb_copper_pour") {
    const layer = element.layer
    return [`${layer}_copper` as PcbRenderLayer]
  }

  if (element.type === "pcb_copper_text") {
    const layer = element.layer
    return [`${layer}_copper` as PcbRenderLayer]
  }

  // Silkscreen elements
  if (
    element.type === "pcb_silkscreen_text" ||
    element.type === "pcb_silkscreen_rect" ||
    element.type === "pcb_silkscreen_circle" ||
    element.type === "pcb_silkscreen_line" ||
    element.type === "pcb_silkscreen_path" ||
    element.type === "pcb_silkscreen_pill" ||
    element.type === "pcb_silkscreen_oval" ||
    element.type === "pcb_silkscreen_graphic"
  ) {
    const layer = element.layer
    return [`${layer}_silkscreen` as PcbRenderLayer]
  }

  // Fabrication note elements
  if (
    element.type === "pcb_fabrication_note_text" ||
    element.type === "pcb_fabrication_note_rect" ||
    element.type === "pcb_fabrication_note_path" ||
    element.type === "pcb_fabrication_note_dimension"
  ) {
    const layer = element.layer
    return [`${layer}_fabrication_note` as PcbRenderLayer]
  }

  // Courtyard elements
  if (
    element.type === "pcb_courtyard_circle" ||
    element.type === "pcb_courtyard_polygon" ||
    element.type === "pcb_courtyard_rect" ||
    element.type === "pcb_courtyard_outline" ||
    element.type === "pcb_courtyard_pill"
  ) {
    const layer = element.layer
    return [`${layer}_courtyard` as PcbRenderLayer]
  }

  if (element.type === "pcb_soldermask_opening") {
    const layer = element.layer
    return [`${layer}_soldermask` as PcbRenderLayer]
  }

  // PCB note elements (user annotations)
  if (
    element.type === "pcb_note_rect" ||
    element.type === "pcb_note_path" ||
    element.type === "pcb_note_text" ||
    element.type === "pcb_note_line" ||
    element.type === "pcb_note_dimension"
  ) {
    const layer = element.layer
    return [`${layer}_user_note` as PcbRenderLayer]
  }

  // Elements without layer filtering (always drawn)
  // These include: pcb_board, pcb_hole, pcb_plated_hole, pcb_via, pcb_cutout
  return []
}
