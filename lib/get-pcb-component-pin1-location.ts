import type {
  AnyCircuitElement,
  PcbComponent,
  PcbPin1Location,
} from "circuit-json"
import {
  applyToPoint,
  compose,
  flipY,
  identity,
  inverse,
  rotate,
  translate,
} from "transformation-matrix"
import { analyzePcbPin1Location } from "./analyze-pcb-pin1-location"

/**
 * Recover pin 1 in the unrotated, top-facing footprint frame from placed pads.
 * Input points are in right-handed board-world mm: +X right, +Y up, +Z above
 * the board. Points receive translation; rotation is board-view CCW degrees.
 * A bottom footprint's X reflection is undone after its board rotation.
 * Geometry is read without mutation, including native-bottom footprints.
 */
export const getPcbComponentPin1Location = (
  circuitJson: readonly AnyCircuitElement[],
  component: PcbComponent,
): PcbPin1Location | null => {
  const origin = component.footprint_origin ?? component.center
  // Paired with Core's PrimitiveComponent._computePcbGlobalTransformBeforeLayout:
  // compose(parentTransform, flipY(), padTransform). Invert T * R * F, so
  // the reflection is applied AFTER undoing the board rotation, not before.
  const boardToFootprint = inverse(
    compose(
      translate(origin.x, origin.y),
      rotate((component.rotation * Math.PI) / 180),
      component.layer === "bottom" ? flipY() : identity(),
    ),
  )
  const toLocal = (point: { x: number; y: number }) =>
    applyToPoint(boardToFootprint, point)
  const pads = circuitJson.flatMap<AnyCircuitElement>((element) => {
    if (
      (element.type !== "pcb_smtpad" && element.type !== "pcb_plated_hole") ||
      element.pcb_component_id !== component.pcb_component_id
    )
      return []
    if (element.type === "pcb_smtpad" && element.shape === "polygon") {
      return [{ ...element, points: element.points.map(toLocal) }]
    }
    return [{ ...element, ...toLocal(element) }]
  })
  return analyzePcbPin1Location(pads)
}
