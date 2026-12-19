import { expect, test } from "bun:test"
import type {
  AnyCircuitElement,
  PcbDifferentialPairPhaseSkew,
  PcbTrace,
  SourceBus,
} from "circuit-json"
import { rotateDEG, translate } from "transformation-matrix"
import {
  createPcbPhaseSkewIndex,
  getPcbPhaseSkewAtPoint,
  transformPCBElement,
  transformPCBElements,
} from "../index"

const wire = (pcb_trace_id: string, y: number): PcbTrace => ({
  type: "pcb_trace",
  pcb_trace_id,
  route: [0, 10].map((x) => ({
    route_type: "wire",
    x,
    y,
    width: 0.2,
    layer: "top",
  })),
})
const leg = (pcb_trace_id: string, y: number, skew: number) => ({
  pcb_trace_id,
  segments: [
    {
      start: { x: 0, y },
      end: { x: 5, y },
      layer: "top" as const,
      width: 0.2,
      start_length_difference_mm: 0,
      end_length_difference_mm: skew,
    },
  ],
})
const pair: PcbDifferentialPairPhaseSkew = {
  type: "pcb_differential_pair_phase_skew",
  pcb_differential_pair_phase_skew_id: "skew",
  source_bus_id: "pair",
  positive_trace: leg("p", 1, 2),
  negative_trace: leg("n", 0, -2),
}
const bus: SourceBus = {
  type: "source_bus",
  source_bus_id: "pair",
  name: "pair",
  source_trace_ids: ["source_p", "source_n"],
  max_length_skew: 0,
}
const positive = wire("p", 1)
const negative = wire("n", 0)
const index = createPcbPhaseSkewIndex([pair, negative, bus, positive])
const candidates = [pair.positive_trace, pair.negative_trace].map(
  ({ pcb_trace_id, segments }) => ({
    pcbTraceId: pcb_trace_id,
    centerline: {
      start: segments[0]!.start,
      end: { ...segments[0]!.end, x: 10 },
    },
  }),
)

test("only indexes complete pairs with both PCB traces and resolves a zero bus limit", () => {
  expect(index.size).toBe(2)
  expect(index.get("n")).toEqual({
    trace: pair.negative_trace,
    maxLengthSkew: 0,
  })
  expect(
    createPcbPhaseSkewIndex([pair, negative, positive]).get("p")?.maxLengthSkew,
  ).toBeUndefined()
  expect(createPcbPhaseSkewIndex([pair, positive]).size).toBe(0)
  expect(createPcbPhaseSkewIndex([pair, negative]).size).toBe(0)
  for (const partial of [
    { ...pair, positive_trace: undefined },
    { ...pair, negative_trace: { pcb_trace_id: "n" } },
  ]) {
    expect(
      createPcbPhaseSkewIndex([
        partial as AnyCircuitElement,
        positive,
        negative,
      ]).size,
    ).toBe(0)
  }
})

test("samples the nearest picked trace, interpolates either sign and preserves measured zero", () => {
  const at = (x: number, y: number) =>
    getPcbPhaseSkewAtPoint({ index, candidates, layer: "top", point: { x, y } })
  expect(at(2.5, 0.8)).toEqual({ pcbTraceId: "p", differenceMm: 1 })
  expect(at(2.5, 0.3)).toEqual({ pcbTraceId: "n", differenceMm: -1 })
  expect(at(0, 1)).toEqual({ pcbTraceId: "p", differenceMm: 0 })
  expect(at(8, 1)).toBeUndefined()
  expect(
    getPcbPhaseSkewAtPoint({
      index,
      candidates,
      layer: "bottom",
      point: { x: 2.5, y: 1 },
    }),
  ).toBeUndefined()
})

test("a closer ordinary trace takes precedence and area hits stay inside measured copper", () => {
  const point = { x: 2.5, y: 0.7 }
  expect(
    getPcbPhaseSkewAtPoint({
      index,
      candidates: [...candidates, { pcbTraceId: "ordinary" }],
      point,
      layer: "top",
    }),
  ).toBeUndefined()
  expect(
    getPcbPhaseSkewAtPoint({
      index,
      candidates: [{ pcbTraceId: "p" }],
      point,
      layer: "top",
    }),
  ).toBeUndefined()
  expect(
    getPcbPhaseSkewAtPoint({
      index,
      candidates: [{ pcbTraceId: "p" }],
      point: { x: 2.5, y: 1.05 },
      layer: "top",
    }),
  ).toEqual({ pcbTraceId: "p", differenceMm: 1 })
})

test("phase skew stays under both traces after translating the board", () => {
  const scene = transformPCBElements(
    structuredClone([positive, negative, pair]),
    translate(10, 4),
  )
  const moved = createPcbPhaseSkewIndex(scene)
  const sample = (pcbTraceId: string, x: number, y: number) =>
    getPcbPhaseSkewAtPoint({
      index: moved,
      candidates: [{ pcbTraceId }],
      layer: "top",
      point: { x, y },
    })
  expect(sample("p", 12.5, 5)?.differenceMm).toBe(1)
  expect(sample("n", 12.5, 4)?.differenceMm).toBe(-1)
  expect(sample("p", 2.5, 1)).toBeUndefined()
  expect(sample("n", 2.5, 0)).toBeUndefined()
})

test("rotating the measurements moves every endpoint and preserves signed values", () => {
  const measured = structuredClone(pair)
  const first = measured.positive_trace.segments[0]!
  measured.positive_trace.segments.push({
    ...first,
    start: { x: 5, y: 1 },
    end: { x: 10, y: 1 },
    start_length_difference_mm: 2,
    end_length_difference_mm: 1,
  })
  transformPCBElement(measured, rotateDEG(90))
  const second = measured.positive_trace.segments[1]!
  expect(second.start.x).toBeCloseTo(-1)
  expect(second.start.y).toBeCloseTo(5)
  expect(second.end.x).toBeCloseTo(-1)
  expect(second.end.y).toBeCloseTo(10)
  expect(second).toMatchObject({
    width: 0.2,
    layer: "top",
    start_length_difference_mm: 2,
    end_length_difference_mm: 1,
  })
  const other = measured.negative_trace.segments[0]!
  expect(other.end.x).toBeCloseTo(0)
  expect(other.end.y).toBeCloseTo(5)
  expect(other.end_length_difference_mm).toBe(-2)
})

test("legacy measurements without per-trace segments do not block board placement", () => {
  const legacy: unknown = {
    ...pair,
    positive_trace: undefined,
    negative_trace: { pcb_trace_id: "n" },
  }
  const board = [legacy as AnyCircuitElement, structuredClone(positive)]
  expect(() => transformPCBElements(board, translate(10, 4))).not.toThrow()
  expect(board[1]).toMatchObject({
    route: [
      { x: 10, y: 5 },
      { x: 20, y: 5 },
    ],
  })
})
