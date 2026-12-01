import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { getElementRenderLayers } from "../lib/get-element-render-layers"

test("getElementRenderLayers returns correct layers for different element types", () => {
  expect(
    getElementRenderLayers({
      type: "pcb_smtpad",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_copper"])
  expect(
    getElementRenderLayers({
      type: "pcb_copper_pour",
      layer: "bottom",
    } as AnyCircuitElement),
  ).toEqual(["bottom_copper"])
  expect(
    getElementRenderLayers({
      type: "pcb_silkscreen_text",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_silkscreen"])
  expect(
    getElementRenderLayers({
      type: "pcb_fabrication_note_text",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_fabrication_note"])
  expect(
    getElementRenderLayers({
      type: "pcb_trace",
      route: [{ layer: "top" }, { layer: "bottom" }],
    } as AnyCircuitElement),
  ).toEqual(["top_copper", "bottom_copper"])
  expect(
    getElementRenderLayers({
      type: "pcb_courtyard_rect",
      layer: "bottom",
    } as AnyCircuitElement),
  ).toEqual(["bottom_courtyard"])
  expect(
    getElementRenderLayers({
      type: "pcb_courtyard_polygon",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_courtyard"])
  expect(
    getElementRenderLayers({ type: "pcb_board" } as AnyCircuitElement),
  ).toEqual([])
})

test("pcb_note elements return user_note layer based on element layer", () => {
  expect(
    getElementRenderLayers({
      type: "pcb_note_rect",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_user_note"])
  expect(
    getElementRenderLayers({
      type: "pcb_note_rect",
      layer: "bottom",
    } as AnyCircuitElement),
  ).toEqual(["bottom_user_note"])
  expect(
    getElementRenderLayers({
      type: "pcb_note_text",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_user_note"])
  expect(
    getElementRenderLayers({
      type: "pcb_note_line",
      layer: "bottom",
    } as AnyCircuitElement),
  ).toEqual(["bottom_user_note"])
  expect(
    getElementRenderLayers({
      type: "pcb_note_path",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_user_note"])
  expect(
    getElementRenderLayers({
      type: "pcb_note_dimension",
      layer: "bottom",
    } as AnyCircuitElement),
  ).toEqual(["bottom_user_note"])
})

test("getElementRenderLayers classifies newer silkscreen, courtyard, fab-note, soldermask, and trace route layers", () => {
  expect(
    getElementRenderLayers({
      type: "pcb_silkscreen_pill",
      layer: "bottom",
    } as AnyCircuitElement),
  ).toEqual(["bottom_silkscreen"])
  expect(
    getElementRenderLayers({
      type: "pcb_silkscreen_oval",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_silkscreen"])
  expect(
    getElementRenderLayers({
      type: "pcb_silkscreen_graphic",
      layer: "bottom",
    } as AnyCircuitElement),
  ).toEqual(["bottom_silkscreen"])
  expect(
    getElementRenderLayers({
      type: "pcb_courtyard_pill",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_courtyard"])
  expect(
    getElementRenderLayers({
      type: "pcb_fabrication_note_dimension",
      layer: "bottom",
    } as AnyCircuitElement),
  ).toEqual(["bottom_fabrication_note"])
  expect(
    getElementRenderLayers({
      type: "pcb_soldermask_opening",
      layer: "top",
    } as AnyCircuitElement),
  ).toEqual(["top_soldermask"])
  expect(
    getElementRenderLayers({
      type: "pcb_trace",
      route: [
        {
          route_type: "via",
          x: 0,
          y: 0,
          from_layer: "top",
          to_layer: "inner1",
        },
        {
          route_type: "through_pad",
          start: { x: 0, y: 0 },
          end: { x: 1, y: 0 },
          width: 0.2,
          start_layer: "inner1",
          end_layer: "bottom",
        },
      ],
    } as AnyCircuitElement),
  ).toEqual(["top_copper", "inner1_copper", "bottom_copper"])
})
