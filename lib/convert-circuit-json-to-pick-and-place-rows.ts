import {
  type AnyCircuitElement,
  type LayerRef,
  type SupplierName,
  getRotationBetweenPcbPin1Locations,
} from "circuit-json"
import { isBareMountingHole } from "./is-bare-mounting-hole"
import type { PcbComponentWithAssemblyRotation } from "./supplier-assembly-rotation"

/** Placement points are in board-world mm (+X right, +Y up), unless flip_y_axis
 * is selected. Rotation describes the selected supplier's placement convention;
 * without a supplier it retains the Circuit JSON board rotation. */
export interface PickAndPlaceRow {
  designator: string
  mid_x: number
  mid_y: number
  layer: LayerRef
  rotation: number
}

export interface PickAndPlaceRotationWarning {
  designator: string
  pcb_component_id: string
  supplier: SupplierName
  reason:
    | "missing_pin1_location"
    | "missing_supplier_pin1_location"
    | "incompatible_pin1_locations"
    | "missing_supplier_assembly_rotation"
  message: string
}

export interface PickAndPlaceConversionOptions {
  flip_y_axis?: boolean
  /**
   * Adjust component rotations from the authored footprint's pin-1 frame to
   * the selected supplier footprint's pin-1 frame and apply any separately
   * supplied factory assembly rotation.
   */
  supplier?: SupplierName
  /** Reject unresolved CAD alignment instead of using the PCB rotation. */
  requireSupplierRotation?: boolean
  /**
   * Called for unresolved CAD alignment and for known CAD angles without a
   * factory reference. By default, only unresolved CAD alignment is logged.
   */
  onRotationWarning?: (warning: PickAndPlaceRotationWarning) => void
}

const normalizeRotation = (rotation: number): number =>
  ((rotation % 360) + 360) % 360

const getPickAndPlaceRotation = (
  {
    pcbComponent,
    designator,
    arePinsInterchangeable,
  }: {
    pcbComponent: PcbComponentWithAssemblyRotation
    designator: string
    arePinsInterchangeable?: boolean
  },
  opts: PickAndPlaceConversionOptions,
): number => {
  const { supplier } = opts
  if (!supplier) return pcbComponent.rotation

  // JLCPCB bottom angles run opposite to the authored PCB angle.
  // The issue-41 diode/SOT-23 A/B captures check this with supplier-zero controls.
  // Convert the side angle before applying the supplier's local-frame offset.
  const rotation =
    supplier === "jlcpcb" && pcbComponent.layer === "bottom"
      ? normalizeRotation(-pcbComponent.rotation)
      : pcbComponent.rotation

  const unresolved = (
    reason: PickAndPlaceRotationWarning["reason"],
  ): number => {
    const message = `${designator}: cannot verify ${supplier} pick-and-place rotation (${reason}); exporting unverified rotation ${rotation} from PCB rotation ${pcbComponent.rotation}.`
    if (opts.requireSupplierRotation) throw new Error(message)
    const warning = {
      designator,
      pcb_component_id: pcbComponent.pcb_component_id,
      supplier,
      reason,
      message,
    }
    if (opts.onRotationWarning) opts.onRotationWarning(warning)
    else console.warn(message)
    return rotation
  }

  if (!pcbComponent.pin1_location) return unresolved("missing_pin1_location")
  const supplierPin1Location =
    pcbComponent.supplier_pin1_location_map?.[supplier]
  if (!supplierPin1Location) return unresolved("missing_supplier_pin1_location")

  const rotationAdjustment = getRotationBetweenPcbPin1Locations(
    supplierPin1Location,
    pcbComponent.pin1_location,
  )
  if (rotationAdjustment === null)
    return unresolved("incompatible_pin1_locations")

  const cadRotation = rotation + rotationAdjustment
  const assemblyOffset =
    pcbComponent.supplier_assembly_rotation_offset_map?.[supplier]
  if (assemblyOffset !== undefined && Number.isFinite(assemblyOffset)) {
    return normalizeRotation(cadRotation + assemblyOffset)
  }
  const fallbackRotation = normalizeRotation(cadRotation)
  if (!arePinsInterchangeable) {
    opts.onRotationWarning?.({
      designator,
      pcb_component_id: pcbComponent.pcb_component_id,
      supplier,
      reason: "missing_supplier_assembly_rotation",
      message: `${designator}: using ${supplier} CAD rotation ${fallbackRotation}°; the factory assembly zero is unverified.`,
    })
  }
  return fallbackRotation
}

/** Prepare fabrication rows without modifying Circuit JSON geometry or metadata.
 * JLCPCB bottom angles are component-side CCW degrees. CAD alignment and known
 * factory offsets are applied once, after converting the board-side angle. */
export const convertCircuitJsonToPickAndPlaceRows = (
  circuitJson: readonly AnyCircuitElement[],
  opts: PickAndPlaceConversionOptions = {},
): PickAndPlaceRow[] => {
  if (opts.requireSupplierRotation && !opts.supplier) {
    throw new Error("requireSupplierRotation requires a supplier")
  }
  const rows: PickAndPlaceRow[] = []
  const sources = new Map(
    circuitJson.flatMap((element) =>
      element.type === "source_component"
        ? [[element.source_component_id, element] as const]
        : [],
    ),
  )
  for (const element of circuitJson) {
    if (element.type === "pcb_component") {
      if (element.do_not_place) continue

      const source_component = sources.get(element.source_component_id)
      if (!source_component) continue
      if (source_component.ftype === "simple_test_point") continue

      if (isBareMountingHole(circuitJson, source_component, element)) continue

      const designator = source_component.name ?? element.pcb_component_id
      const placementPosition = element.footprint_origin ?? element.center
      rows.push({
        designator,
        mid_x: placementPosition.x,
        mid_y: placementPosition.y * (opts.flip_y_axis ? -1 : 1),
        layer: element.layer,
        rotation: getPickAndPlaceRotation(
          {
            pcbComponent: element,
            designator,
            arePinsInterchangeable: source_component.are_pins_interchangeable,
          },
          opts,
        ),
      })
    }
  }
  return rows
}
