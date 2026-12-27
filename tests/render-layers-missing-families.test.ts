import { expect, test } from "bun:test"
import { getElementRenderLayers } from "../lib/get-element-render-layers"
import type { AnyCircuitElement } from "circuit-json"

const layerOf = (type: string, layer: "top" | "bottom") =>
  getElementRenderLayers({ type, layer } as AnyCircuitElement)

test("silkscreen graphic reports the silkscreen layer", () => {
  expect(layerOf("pcb_silkscreen_graphic", "top")).toEqual(["top_silkscreen"])
  expect(layerOf("pcb_silkscreen_graphic", "bottom")).toEqual([
    "bottom_silkscreen",
  ])
})

test("courtyard pill reports the courtyard layer", () => {
  expect(layerOf("pcb_courtyard_pill", "top")).toEqual(["top_courtyard"])
  expect(layerOf("pcb_courtyard_pill", "bottom")).toEqual(["bottom_courtyard"])
})

test("fabrication note dimension reports the fabrication note layer", () => {
  expect(layerOf("pcb_fabrication_note_dimension", "top")).toEqual([
    "top_fabrication_note",
  ])
  expect(layerOf("pcb_fabrication_note_dimension", "bottom")).toEqual([
    "bottom_fabrication_note",
  ])
})
