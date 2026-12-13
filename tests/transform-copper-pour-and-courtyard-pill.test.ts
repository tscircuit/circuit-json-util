import { expect, test } from "bun:test"
import type {
  AnyCircuitElement,
  PcbCopperPourPolygon,
  PcbCopperPourRect,
  PcbCopperText,
  PcbCourtyardPill,
} from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import {
  applyToPoint,
  compose,
  rotateDEG,
  translate,
} from "transformation-matrix"
import { transformPCBElement, transformPCBElements } from "../index"

test("transforms rect pcb_copper_pour center and rotation", () => {
  const pour: PcbCopperPourRect = {
    type: "pcb_copper_pour",
    pcb_copper_pour_id: "pour_rect_1",
    shape: "rect",
    layer: "top",
    covered_with_solder_mask: true,
    center: { x: 2, y: 3 },
    width: 10,
    height: 4,
    rotation: 15,
  }

  const matrix = compose(translate(10, -5), rotateDEG(90))
  const result = transformPCBElement(
    structuredClone(pour),
    matrix,
  ) as PcbCopperPourRect

  const expectedCenter = applyToPoint(matrix, pour.center)
  expect(result.center.x).toBeCloseTo(expectedCenter.x, 6)
  expect(result.center.y).toBeCloseTo(expectedCenter.y, 6)
  expect(result.rotation).toBeCloseTo(105, 6)
  expect(result.width).toBe(10)
  expect(result.height).toBe(4)
})

test("transforms polygon pcb_copper_pour points", () => {
  const pour: PcbCopperPourPolygon = {
    type: "pcb_copper_pour",
    pcb_copper_pour_id: "pour_poly_1",
    shape: "polygon",
    layer: "bottom",
    covered_with_solder_mask: true,
    points: [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 2 },
    ],
  }

  const matrix = compose(translate(5, 7), rotateDEG(90))
  const [result] = transformPCBElements([structuredClone(pour)], matrix) as [
    PcbCopperPourPolygon,
  ]

  for (let i = 0; i < pour.points.length; i++) {
    const point = pour.points[i]!
    const resultPoint = result.points[i]!
    const expected = applyToPoint(matrix, point)
    expect(resultPoint.x).toBeCloseTo(expected.x, 6)
    expect(resultPoint.y).toBeCloseTo(expected.y, 6)
  }
})

test("transforms pcb_copper_text anchor_position and ccw_rotation", () => {
  const text: PcbCopperText = {
    type: "pcb_copper_text",
    pcb_copper_text_id: "ct_1",
    pcb_component_id: "pc_1",
    layer: "top",
    font: "tscircuit2024",
    font_size: 1,
    text: "GND",
    anchor_position: { x: 1, y: 2 },
    anchor_alignment: "center",
    ccw_rotation: 30,
  }

  const matrix = compose(translate(4, -3), rotateDEG(90))
  const result = transformPCBElement(
    structuredClone(text),
    matrix,
  ) as PcbCopperText

  const expectedAnchor = applyToPoint(matrix, text.anchor_position!)
  expect(result.anchor_position!.x).toBeCloseTo(expectedAnchor.x, 6)
  expect(result.anchor_position!.y).toBeCloseTo(expectedAnchor.y, 6)
  expect(result.ccw_rotation).toBeCloseTo(120, 6)
})

test("transforms pcb_courtyard_pill center and swaps dimensions on odd quarter-turns", () => {
  const pill: PcbCourtyardPill = {
    type: "pcb_courtyard_pill",
    pcb_courtyard_pill_id: "cp_1",
    pcb_component_id: "pc_1",
    layer: "top",
    center: { x: 2, y: -1 },
    width: 8,
    height: 3,
    radius: 1.5,
  }

  const translateMatrix = translate(5, 6)
  const translated = transformPCBElement(
    structuredClone(pill),
    translateMatrix,
  ) as PcbCourtyardPill
  expect(translated.center.x).toBeCloseTo(7, 6)
  expect(translated.center.y).toBeCloseTo(5, 6)
  expect(translated.width).toBe(8)
  expect(translated.height).toBe(3)

  const rotateMatrix = compose(translate(10, 0), rotateDEG(90))
  const rotated = transformPCBElement(
    structuredClone(pill),
    rotateMatrix,
  ) as PcbCourtyardPill
  const expectedCenter = applyToPoint(rotateMatrix, pill.center)
  expect(rotated.center.x).toBeCloseTo(expectedCenter.x, 6)
  expect(rotated.center.y).toBeCloseTo(expectedCenter.y, 6)
  expect(rotated.width).toBe(3)
  expect(rotated.height).toBe(8)
  expect(rotated.radius).toBe(1.5)
})

test("renders transformed copper pours, copper text, and courtyard pill visually", async () => {
  const board: AnyCircuitElement[] = [
    {
      type: "pcb_board",
      pcb_board_id: "pcb_board_1",
      center: { x: 0, y: 0 },
      width: 30,
      height: 30,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
    {
      type: "pcb_copper_pour",
      pcb_copper_pour_id: "pour_rect_vis",
      shape: "rect",
      layer: "top",
      covered_with_solder_mask: true,
      center: { x: -6, y: 4 },
      width: 6,
      height: 3,
      rotation: 15,
    },
    {
      type: "pcb_copper_pour",
      pcb_copper_pour_id: "pour_poly_vis",
      shape: "polygon",
      layer: "top",
      covered_with_solder_mask: true,
      points: [
        { x: 2, y: 2 },
        { x: 8, y: 2 },
        { x: 6, y: 6 },
      ],
    },
    {
      type: "pcb_copper_text",
      pcb_copper_text_id: "ct_vis",
      pcb_component_id: "pc_1",
      layer: "top",
      font: "tscircuit2024",
      font_size: 1.5,
      text: "GND",
      anchor_position: { x: -5, y: -5 },
      anchor_alignment: "center",
      ccw_rotation: 30,
    },
    {
      type: "pcb_courtyard_pill",
      pcb_courtyard_pill_id: "cp_vis",
      pcb_component_id: "pc_1",
      layer: "top",
      center: { x: 5, y: -5 },
      width: 8,
      height: 3,
      radius: 1.5,
    },
  ]

  await expect(
    convertCircuitJsonToPcbSvg(board, { showCourtyards: true }),
  ).toMatchSvgSnapshot(import.meta.path, "original")

  const transform = compose(translate(2, -1), rotateDEG(90))
  const transformed: AnyCircuitElement[] = [
    board[0]!,
    ...transformPCBElements(structuredClone(board.slice(1)), transform),
  ]

  await expect(
    convertCircuitJsonToPcbSvg(transformed, { showCourtyards: true }),
  ).toMatchSvgSnapshot(import.meta.path, "transformed")
})
