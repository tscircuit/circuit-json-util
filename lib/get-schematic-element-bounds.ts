import {
  LEGACY_SCHEMATIC_LENGTH_UNIT,
  type SchematicComponent,
  type SchematicNetLabel,
  type SchematicTrace,
} from "circuit-json"
import { getSchematicLengthUnitScale } from "./convert-schematic-length-unit"

export type SchematicElementWithBounds =
  | SchematicComponent
  | SchematicNetLabel
  | SchematicTrace

export interface SchematicElementBounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
  width: number
  height: number
  center: {
    x: number
    y: number
  }
}

const SCHEMATIC_TRACE_WIDTH = 0.1
const SCHEMATIC_NET_LABEL_FONT_SIZE = 0.18
const SCHEMATIC_NET_LABEL_HEIGHT = 0.2

// Default dimensions are expressed in legacy schematic units.
const getDefaultSizeScale = (element: SchematicNetLabel | SchematicTrace) =>
  getSchematicLengthUnitScale(
    LEGACY_SCHEMATIC_LENGTH_UNIT,
    element.schematic_length_unit ?? LEGACY_SCHEMATIC_LENGTH_UNIT,
  )

const createBounds = ({
  minX,
  minY,
  maxX,
  maxY,
}: {
  minX: number
  minY: number
  maxX: number
  maxY: number
}): SchematicElementBounds => {
  const width = maxX - minX
  const height = maxY - minY

  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    center: {
      x: minX + width / 2,
      y: minY + height / 2,
    },
  }
}

const getSchematicNetLabelBounds = (
  netLabel: SchematicNetLabel,
): SchematicElementBounds => {
  const scale =
    netLabel.font_size == null
      ? getDefaultSizeScale(netLabel)
      : netLabel.font_size / SCHEMATIC_NET_LABEL_FONT_SIZE
  const labelLength = (netLabel.text.length + 1) * 0.12 * scale
  const labelHeight = SCHEMATIC_NET_LABEL_HEIGHT * scale
  const anchor = netLabel.anchor_position

  if (!anchor) {
    const isVertical =
      netLabel.anchor_side === "top" || netLabel.anchor_side === "bottom"
    const width = isVertical ? labelHeight : labelLength
    const height = isVertical ? labelLength : labelHeight

    return createBounds({
      minX: netLabel.center.x - width / 2,
      minY: netLabel.center.y - height / 2,
      maxX: netLabel.center.x + width / 2,
      maxY: netLabel.center.y + height / 2,
    })
  }

  switch (netLabel.anchor_side) {
    case "left":
      return createBounds({
        minX: anchor.x,
        minY: anchor.y - labelHeight / 2,
        maxX: anchor.x + labelLength,
        maxY: anchor.y + labelHeight / 2,
      })
    case "right":
      return createBounds({
        minX: anchor.x - labelLength,
        minY: anchor.y - labelHeight / 2,
        maxX: anchor.x,
        maxY: anchor.y + labelHeight / 2,
      })
    case "top":
      return createBounds({
        minX: anchor.x - labelHeight / 2,
        minY: anchor.y - labelLength,
        maxX: anchor.x + labelHeight / 2,
        maxY: anchor.y,
      })
    case "bottom":
      return createBounds({
        minX: anchor.x - labelHeight / 2,
        minY: anchor.y,
        maxX: anchor.x + labelHeight / 2,
        maxY: anchor.y + labelLength,
      })
  }
}

/**
 * Returns the axis-aligned bounds of a schematic component, net label, or
 * trace. Trace bounds include the rendered trace width. An empty trace has no
 * drawable geometry and returns null.
 */
export const getSchematicElementBounds = (
  element: SchematicElementWithBounds,
): SchematicElementBounds | null => {
  if (element.type === "schematic_component") {
    return createBounds({
      minX: element.center.x - element.size.width / 2,
      minY: element.center.y - element.size.height / 2,
      maxX: element.center.x + element.size.width / 2,
      maxY: element.center.y + element.size.height / 2,
    })
  }

  if (element.type === "schematic_net_label") {
    return getSchematicNetLabelBounds(element)
  }

  const points = [
    ...element.edges.flatMap((edge) => [edge.from, edge.to]),
    ...element.junctions,
  ]
  if (points.length === 0) return null

  const halfTraceWidth =
    (SCHEMATIC_TRACE_WIDTH * getDefaultSizeScale(element)) / 2
  return createBounds({
    minX: Math.min(...points.map((point) => point.x)) - halfTraceWidth,
    minY: Math.min(...points.map((point) => point.y)) - halfTraceWidth,
    maxX: Math.max(...points.map((point) => point.x)) + halfTraceWidth,
    maxY: Math.max(...points.map((point) => point.y)) + halfTraceWidth,
  })
}
