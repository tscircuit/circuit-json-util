import { expect, test } from "bun:test"
import { pcb_component, type PcbSmtPadCircle } from "circuit-json"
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
  for (const flip of [identity(), flipY()]) {
    for (const angle of [0, 90, 180, 270]) {
      const component = pcb_component.parse({
        type: "pcb_component",
        pcb_component_id: "pcb_component_1",
        source_component_id: "source_component_1",
        center: { x: 0, y: 0 },
        width: 1,
        height: 1,
        rotation: 0,
        layer: "top",
        body_outline: [
          { x: 1, y: 0.2 },
          { x: 2, y: 0.2 },
          { x: 2, y: 1.2 },
        ],
      })
      const pad: PcbSmtPadCircle = {
        type: "pcb_smtpad",
        pcb_smtpad_id: "pad1",
        pcb_component_id: component.pcb_component_id,
        layer: "top",
        shape: "circle",
        x: 1,
        y: 0.2,
        radius: 0.1,
      }
      transformPCBElements(
        [component, pad],
        compose(translate(5, -3), rotateDEG(angle), flip),
      )
      expect(component.body_outline?.[0]).toEqual({ x: pad.x, y: pad.y })
      repositionPcbComponentTo([component, pad], component.pcb_component_id, {
        x: -6,
        y: 8,
      })
      expect(component.body_outline?.[0]).toEqual({ x: pad.x, y: pad.y })
    }
  }
  expect(categorizeErrorOrWarning("pcb_component_courtyard_size_warning")).toBe(
    "placement",
  )
})
