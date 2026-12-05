import { expect, test } from "bun:test"
import {
  type AnyCircuitElement,
  type PcbSmtPadCircle,
  pcb_board,
  pcb_component,
  pcb_note_text,
} from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import {
  compose,
  flipY,
  identity,
  rotateDEG,
  translate,
} from "transformation-matrix"
import {
  categorizeErrorOrWarning,
  repositionPcbComponentTo,
  transformPCBElements,
} from "../index"

test("body points follow physical pads through rotation, layer flips and layout", () => {
  const circuitJson: AnyCircuitElement[] = [
    pcb_board.parse({
      type: "pcb_board",
      pcb_board_id: "pcb_board_1",
      center: { x: 0, y: 0 },
      width: 20,
      height: 16,
      num_layers: 2,
    }),
    pcb_note_text.parse({
      type: "pcb_note_text",
      text: "Red = top; blue = bottom. Dots mark gray body corners.",
      anchor_position: { x: 0, y: 7 },
      font_size: 0.45,
      layer: "top",
    }),
  ]
  for (const { layer, reflection, y } of [
    { layer: "top", reflection: identity(), y: 3 },
    { layer: "bottom", reflection: flipY(), y: -3 },
  ] as const) {
    for (const { ccwRotationDegrees, x } of [
      { ccwRotationDegrees: 0, x: -6 },
      { ccwRotationDegrees: 90, x: -2 },
      { ccwRotationDegrees: 180, x: 2 },
      { ccwRotationDegrees: 270, x: 6 },
    ]) {
      const component = pcb_component.parse({
        type: "pcb_component",
        pcb_component_id: `pcb_component_${layer}_${ccwRotationDegrees}`,
        source_component_id: `source_component_${layer}_${ccwRotationDegrees}`,
        center: { x: 0, y: 0 },
        width: 1,
        height: 1,
        rotation: 0,
        layer,
        body_outline: [
          { x: 1, y: 0.2 },
          { x: 2, y: 0.2 },
          { x: 2, y: 1.2 },
        ],
      })
      const pads: PcbSmtPadCircle[] = component.body_outline!.map(
        (corner, index) => ({
          type: "pcb_smtpad",
          pcb_smtpad_id: `pcb_smtpad_${layer}_${ccwRotationDegrees}_${index}`,
          pcb_component_id: component.pcb_component_id,
          layer,
          shape: "circle",
          x: corner.x,
          y: corner.y,
          radius: 0.1,
        }),
      )
      const placedGeometry = [component, ...pads]
      transformPCBElements(
        placedGeometry,
        compose(translate(5, -3), rotateDEG(ccwRotationDegrees), reflection),
      )
      for (const [corner, pad] of pads.entries()) {
        expect(component.body_outline![corner]).toEqual({ x: pad.x, y: pad.y })
      }
      repositionPcbComponentTo(placedGeometry, component.pcb_component_id, {
        x,
        y,
      })
      for (const [corner, pad] of pads.entries()) {
        expect(component.body_outline![corner]).toEqual({ x: pad.x, y: pad.y })
      }
      circuitJson.push(
        ...placedGeometry,
        {
          type: "pcb_fabrication_note_path",
          pcb_fabrication_note_path_id: `body_${layer}_${ccwRotationDegrees}`,
          pcb_component_id: component.pcb_component_id,
          layer,
          route: [...component.body_outline!, component.body_outline![0]!],
          stroke_width: 0.05,
        },
        pcb_note_text.parse({
          type: "pcb_note_text",
          text: `${layer} / ${ccwRotationDegrees} deg`,
          anchor_position: { x, y: y - 2.5 },
          font_size: 0.4,
          layer,
        }),
      )
    }
  }
  expect(categorizeErrorOrWarning("pcb_component_courtyard_size_warning")).toBe(
    "placement",
  )
  expect(
    convertCircuitJsonToPcbSvg(circuitJson, { layer: "top" }),
  ).toMatchSvgSnapshot(import.meta.path, "top")
  expect(
    convertCircuitJsonToPcbSvg(circuitJson, { layer: "bottom" }),
  ).toMatchSvgSnapshot(import.meta.path, "bottom")
})
