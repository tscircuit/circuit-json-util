import { expect, test } from "bun:test"
import type {
  PcbBend,
  PcbBreakoutPoint,
  PcbGroundPlaneRegion,
  PcbStiffenerPolygon,
  PcbStiffenerRect,
} from "circuit-json"
import { compose, rotateDEG, scale, translate } from "transformation-matrix"
import { transformPCBElements } from "../lib/transform-soup-elements"

test("transformPCBElements transforms pcb_stiffener (rect and polygon), pcb_bend, pcb_ground_plane_region, and pcb_breakout_point", () => {
  const stiffRect: PcbStiffenerRect = {
    type: "pcb_stiffener",
    pcb_stiffener_id: "stiff_rect",
    pcb_board_id: "board_1",
    layer: "bottom",
    material: "fr4",
    thickness: 0.4,
    shape: "rect",
    center: { x: 2, y: 0 },
    width: 6,
    height: 2,
    rotation: 30,
  }
  const stiffPoly: PcbStiffenerPolygon = {
    type: "pcb_stiffener",
    pcb_stiffener_id: "stiff_poly",
    pcb_board_id: "board_1",
    layer: "top",
    material: "polyimide",
    thickness: 0.2,
    shape: "polygon",
    outline: [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
    ],
  }
  const bend: PcbBend = {
    type: "pcb_bend",
    pcb_bend_id: "bend_1",
    pcb_board_id: "board_1",
    start: { x: 1, y: 0 },
    end: { x: 1, y: 4 },
    bend_angle: 90,
    bend_radius: 1.5,
    bend_side: "left",
  }
  const gpr: PcbGroundPlaneRegion = {
    type: "pcb_ground_plane_region",
    pcb_ground_plane_region_id: "gpr_1",
    pcb_ground_plane_id: "gp_1",
    layer: "top",
    points: [
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 2 },
    ],
  }
  const bp: PcbBreakoutPoint = {
    type: "pcb_breakout_point",
    pcb_breakout_point_id: "bp_1",
    pcb_group_id: "grp_1",
    x: 2,
    y: -1,
  }

  transformPCBElements(
    [stiffRect, stiffPoly, bend, gpr, bp],
    compose(translate(10, 20), rotateDEG(90)),
  )

  expect(stiffRect.center.x).toBeCloseTo(10)
  expect(stiffRect.center.y).toBeCloseTo(22)
  expect(stiffRect.rotation).toBeCloseTo(120)

  const [sp0, sp1, sp2] = stiffPoly.outline
  expect(sp0!.x).toBeCloseTo(10)
  expect(sp0!.y).toBeCloseTo(20)
  expect(sp1!.x).toBeCloseTo(10)
  expect(sp1!.y).toBeCloseTo(22)
  expect(sp2!.x).toBeCloseTo(9)
  expect(sp2!.y).toBeCloseTo(22)

  expect(bend.start.x).toBeCloseTo(10)
  expect(bend.start.y).toBeCloseTo(21)
  expect(bend.end.x).toBeCloseTo(6)
  expect(bend.end.y).toBeCloseTo(21)
  expect(bend.bend_side).toBe("left")

  const [gp0, gp1, gp2] = gpr.points
  expect(gp0!.x).toBeCloseTo(10)
  expect(gp0!.y).toBeCloseTo(20)
  expect(gp1!.x).toBeCloseTo(10)
  expect(gp1!.y).toBeCloseTo(23)
  expect(gp2!.x).toBeCloseTo(8)
  expect(gp2!.y).toBeCloseTo(23)

  expect(bp.x).toBeCloseTo(11)
  expect(bp.y).toBeCloseTo(22)
})

test("transformPCBElements flips pcb_bend bend_side under reflection", () => {
  const bend: PcbBend = {
    type: "pcb_bend",
    pcb_bend_id: "bend_mirror",
    pcb_board_id: "board_1",
    start: { x: 2, y: 1 },
    end: { x: 2, y: 5 },
    bend_angle: 90,
    bend_radius: 1,
    bend_side: "left",
  }

  transformPCBElements([bend], scale(-1, 1))

  expect(bend.start.x).toBeCloseTo(-2)
  expect(bend.start.y).toBeCloseTo(1)
  expect(bend.end.x).toBeCloseTo(-2)
  expect(bend.end.y).toBeCloseTo(5)
  expect(bend.bend_side).toBe("right")
})
