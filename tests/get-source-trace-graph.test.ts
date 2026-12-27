import { expect, test } from "bun:test"
import type { AnyCircuitElement, SourcePort, SourceTrace } from "circuit-json"
import { getSourceTraceGraph } from "../index"
import twoBoards from "./assets/two-boards.json"
import controller from "./fixtures/controller-board/controller.circuit.json"

const resistor = (id: string) => ({
  type: "source_component" as const,
  ftype: "simple_resistor" as const,
  source_component_id: id,
  name: "R",
  resistance: 470,
})
const pin = (id: string, owner?: string): SourcePort => ({
  type: "source_port",
  source_port_id: id,
  source_component_id: owner,
  name: id,
})
function trace(id: string, pins: string[], nets: string[] = []): SourceTrace {
  return {
    type: "source_trace",
    source_trace_id: id,
    connected_source_port_ids: pins,
    connected_source_net_ids: nets,
    max_length: 7,
    min_trace_thickness: 0.25,
  }
}

test("the public export works with traces before their pins and preserves constraints", () => {
  const data = [
    trace("a", ["p", "q"]),
    trace("b", ["q", "p"]),
    pin("p", "left"),
    pin("q", "right"),
    resistor("right"),
    resistor("left"),
    resistor("isolated"),
  ]
  const before = structuredClone(data)
  const graph = getSourceTraceGraph(data)
  expect(graph.nodes).toHaveLength(3)
  expect(graph.options).toEqual({
    type: "undirected",
    multi: true,
    allowSelfLoops: true,
  })
  expect(
    graph.edges.map(({ key, source, target }) => [key, source, target]),
  ).toEqual([
    ["trace:a", "component:left", "component:right"],
    ["trace:b", "component:right", "component:left"],
  ])
  expect(graph.edges[0]?.attributes).toMatchObject({
    trace: { source_trace_id: "a", max_length: 7, min_trace_thickness: 0.25 },
    sourcePort: { source_port_id: "p" },
    targetPort: { source_port_id: "q" },
    weight: 1,
  })
  expect(data).toEqual(before)
})

test("two different pins on one component make a loop while repeated IDs do not", () => {
  const g = getSourceTraceGraph([
    resistor("x"),
    pin("p", "x"),
    pin("q", "x"),
    trace("t", ["p", "q", "p"]),
    trace("repeated", ["p", "p"]),
  ])
  expect(g.edges).toHaveLength(1)
  expect(g.edges[0]).toMatchObject({
    source: "component:x",
    target: "component:x",
  })
  expect(g.attributes.skippedTraceIds).toEqual(["repeated"])
})

test("a multi-drop trace has one junction and unit cost between any two terminals", () => {
  const g = getSourceTraceGraph([
    resistor("x"),
    pin("p", "x"),
    pin("q", "x"),
    pin("boundary"),
    {
      type: "source_net",
      source_net_id: "x",
      name: "GND",
      member_source_group_ids: [],
      is_ground: true,
    },
    trace("x", ["p", "q", "boundary"], ["x", "x"]),
  ])
  expect(g.nodes.map((n) => n.key).sort()).toEqual([
    "component:x",
    "net:x",
    "port:boundary",
    "trace:x",
  ])
  expect(g.edges.map((e) => e.source)).toEqual([
    "component:x",
    "component:x",
    "port:boundary",
    "net:x",
  ])
  expect(new Set(g.edges.map((e) => e.key)).size).toBe(4)
  expect(
    g.edges.every((e) => e.target === "trace:x" && e.attributes.weight === 0.5),
  ).toBe(true)
  expect(
    g.nodes.find((n) => n.key === "net:x")?.attributes.element,
  ).toMatchObject({ is_ground: true })
})

test("a missing endpoint skips the whole trace and never creates a shortcut", () => {
  const g = getSourceTraceGraph([
    pin("broken", "absent"),
    pin("a"),
    pin("b"),
    trace("owner", ["a", "broken"]),
    trace("partial", ["a", "b", "missing"]),
    trace("noNet", ["a", "b"], ["missing"]),
    trace("empty", []),
    trace("ok", ["a", "b"]),
  ])
  expect(g.attributes.skippedTraceIds).toEqual([
    "owner",
    "partial",
    "noNet",
    "empty",
  ])
  expect(g.edges.map((e) => e.key)).toEqual(["trace:ok"])
})

test("conflicting identifiers fail explicitly within each kind", () => {
  for (const element of [resistor("x"), pin("x"), trace("x", [])]) {
    expect(() => getSourceTraceGraph([element, element])).toThrow(
      /Duplicate.*x/,
    )
  }
})

test("the controller links components through named nets, even with no direct pin pairs", () => {
  const g = getSourceTraceGraph(controller as AnyCircuitElement[])
  expect(g.nodes).toHaveLength(42)
  expect(g.edges).toHaveLength(69)
  expect(g.attributes.skippedTraceIds).toEqual([])
  expect(
    g.edges.every(
      (e) => e.source.startsWith("component:") && e.target.startsWith("net:"),
    ),
  ).toBe(true)
  const onEnable = g.edges
    .filter((e) => e.target === "net:source_net_9")
    .map((e) => e.source)
  expect(onEnable).toContain("component:source_component_11")
  expect(onEnable).toContain("component:source_component_12")
  const h = getSourceTraceGraph(twoBoards as AnyCircuitElement[])
  expect(h.nodes).toHaveLength(6)
  expect(h.edges).toHaveLength(2)
  expect(h.edges.every((e) => e.attributes.targetPort != null)).toBe(true)
})
